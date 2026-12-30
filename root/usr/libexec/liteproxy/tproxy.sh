#!/bin/sh

ENV_FILE="/var/run/liteproxy/env.sh"
TABLE="liteproxy"
FWMARK="1"
RT_TABLE="100"
ROUTING_MARK="255"

stop_rules() {
	nft delete table inet "$TABLE" 2>/dev/null || true
	while ip rule del fwmark "$FWMARK" table "$RT_TABLE" 2>/dev/null; do :; done
	ip route flush table "$RT_TABLE" 2>/dev/null || true
	while ip -6 rule del fwmark "$FWMARK" table "$RT_TABLE" 2>/dev/null; do :; done
	ip -6 route flush table "$RT_TABLE" 2>/dev/null || true
}

start_rules() {
	stop_rules
	[ -f "$ENV_FILE" ] && . "$ENV_FILE"

	TPROXY_ENABLED="${TPROXY_ENABLED:-1}"
	TPROXY_PORT="${TPROXY_PORT:-7895}"
	DNS_HIJACK="${DNS_HIJACK:-1}"
	DNS_PORT="${DNS_PORT:-1053}"
	BLOCK_QUIC="${BLOCK_QUIC:-1}"
	BYPASS_IPS="${BYPASS_IPS:-}"
	IPV6_ENABLE="${IPV6_ENABLE:-0}"
	PROXY_MODE="${PROXY_MODE:-rule}"
	BYPASS_CN="${BYPASS_CN:-1}"
	CN_FILE="/etc/liteproxy/rules/cn_ipv4.txt"

	# In direct mode, skip TProxy completely so traffic runs at 100% HW offload line rate
	if [ "$PROXY_MODE" = "direct" ]; then
		TPROXY_ENABLED="0"
	fi

	if [ "$TPROXY_ENABLED" != "1" ] && [ "$DNS_HIJACK" != "1" ]; then
		return 0
	fi

	if [ "$TPROXY_ENABLED" = "1" ]; then
		ip rule add fwmark "$FWMARK" table "$RT_TABLE" pref 100
		ip route replace local 0.0.0.0/0 dev lo table "$RT_TABLE"
		if [ "$IPV6_ENABLE" = "1" ]; then
			ip -6 rule add fwmark "$FWMARK" table "$RT_TABLE" pref 100
			ip -6 route replace local ::/0 dev lo table "$RT_TABLE"
		fi
	fi

	USE_CN_SET="0"
	if [ "$TPROXY_ENABLED" = "1" ] && [ "$BYPASS_CN" = "1" ] && [ -s "$CN_FILE" ]; then
		USE_CN_SET="1"
	fi

	NFT_FILE="/var/run/liteproxy/rules.nft"
	{
		echo "table inet $TABLE {"

		if [ -n "$BYPASS_IPS" ]; then
			echo "  set bypass_ips {"
			echo "    type ipv4_addr"
			echo "    flags interval"
			echo "    elements = { $BYPASS_IPS }"
			echo "  }"
		fi

		if [ "$USE_CN_SET" = "1" ]; then
			echo "  set cn_ip {"
			echo "    type ipv4_addr"
			echo "    flags interval"
			echo "    auto-merge"
			printf "    elements = { "
			awk '/^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+\/[0-9]+$/{if(c++)printf ", "; printf "%s",$0}' "$CN_FILE"
			echo " }"
			echo "  }"
		fi

		if [ "$DNS_HIJACK" = "1" ]; then
			echo "  chain dns_prerouting {"
			echo "    type nat hook prerouting priority dstnat - 10; policy accept;"
			echo "    iifname != \"br-lan\" return"
			[ -n "$BYPASS_IPS" ] && echo "    ip saddr @bypass_ips return"
			echo "    meta l4proto { tcp, udp } th dport 53 redirect to :$DNS_PORT"
			echo "  }"
		fi

		if [ "$TPROXY_ENABLED" = "1" ]; then
			echo "  chain prerouting {"
			echo "    type filter hook prerouting priority mangle; policy accept;"
			echo "    meta mark $ROUTING_MARK return"
			echo "    iifname \"lo\" meta mark $FWMARK meta l4proto { tcp, udp } tproxy ip to 127.0.0.1:$TPROXY_PORT accept"
			if [ "$IPV6_ENABLE" = "1" ]; then
				echo "    iifname \"lo\" meta mark $FWMARK meta l4proto { tcp, udp } tproxy ip6 to [::1]:$TPROXY_PORT accept"
			fi
			echo "    iifname != \"br-lan\" return"
			[ -n "$BYPASS_IPS" ] && echo "    ip saddr @bypass_ips return"
			echo "    meta l4proto { tcp, udp } th dport 53 return"
			echo "    ip daddr { 0.0.0.0/8, 10.0.0.0/8, 100.64.0.0/10, 127.0.0.0/8, 169.254.0.0/16, 172.16.0.0/12, 192.168.0.0/16, 224.0.0.0/4, 240.0.0.0/4 } return"
			echo "    ip6 daddr { ::1/128, fc00::/7, fe80::/10, ff00::/8 } return"
			[ "$USE_CN_SET" = "1" ] && echo "    ip daddr @cn_ip return"
			if [ "$BLOCK_QUIC" = "1" ]; then
				echo "    udp dport 443 reject"
			fi
			echo "    meta nfproto ipv4 meta l4proto { tcp, udp } tproxy ip to 127.0.0.1:$TPROXY_PORT meta mark set $FWMARK accept"
			if [ "$IPV6_ENABLE" = "1" ]; then
				echo "    meta nfproto ipv6 meta l4proto { tcp, udp } tproxy ip6 to [::1]:$TPROXY_PORT meta mark set $FWMARK accept"
			fi
			echo "  }"

			echo "  chain output {"
			echo "    type route hook output priority mangle; policy accept;"
			echo "    meta mark $ROUTING_MARK return"
			echo "    ip daddr 198.18.0.0/15 meta l4proto { tcp, udp } meta mark set $FWMARK accept"
			echo "  }"
		fi

		echo "}"
	} > "$NFT_FILE"

	nft -f "$NFT_FILE"
}

case "$1" in
	start) start_rules ;;
	stop) stop_rules ;;
	restart) start_rules ;;
	status) nft list table inet "$TABLE" 2>/dev/null || echo "inactive" ;;
	*) echo "Usage: $0 {start|stop|restart|status}" >&2; exit 1 ;;
esac
