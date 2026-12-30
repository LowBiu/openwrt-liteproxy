'use strict';

import * as fs from 'fs';

const STATE_PATH = '/etc/liteproxy/state.json';
const RULES_DIR = '/etc/liteproxy/rules';
const RUN_DIR = '/var/run/liteproxy';
const CONFIG_PATH = '/var/run/liteproxy/config.json';
const ENV_PATH = '/var/run/liteproxy/env.sh';
const LOG_PATH = '/var/run/liteproxy/mihomo.log';
const MIHOMO_BIN = '/usr/bin/mihomo-lite';

const PATHS = {
	STATE_PATH, RULES_DIR, RUN_DIR, CONFIG_PATH, ENV_PATH, LOG_PATH, MIHOMO_BIN
};

function default_state() {
	return {
		enabled: false,
		mode: 'rule',
		selected: '',
		nodes: [],
		subscriptions: [],
		dns: {
			hijack: true,
			enhanced_mode: 'fake-ip',
			ipv6: false,
			direct_dns: ['223.5.5.5', '119.29.29.29'],
			proxy_dns: ['https://1.1.1.1/dns-query', 'https://8.8.8.8/dns-query'],
			fake_ip_filter: [
				'*.lan',
				'*.local',
				'+.msftconnecttest.com',
				'+.msftncsi.com',
				'localhost.ptlogin2.qq.com',
				'time.*.com',
				'ntp.*.com',
				'+.stun.*.*',
				'+.market.xiaomi.com'
			]
		},
		rulesets: [
			{
				id: 'ads',
				name: '广告拦截 · MetaCubeX 全量 (Ads)',
				behavior: 'domain',
				format: 'mrs',
				url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/category-ads-all.mrs',
				action: 'REJECT',
				enabled: true
			},
			{
				id: 'acl4ssr_banad',
				name: '广告拦截 · ACL4SSR 网页广告',
				behavior: 'classical',
				format: 'text',
				url: 'https://testingcf.jsdelivr.net/gh/ACL4SSR/ACL4SSR@master/Clash/BanAD.list',
				action: 'REJECT',
				enabled: true
			},
			{
				id: 'acl4ssr_banprog',
				name: '广告拦截 · ACL4SSR 应用/开屏广告',
				behavior: 'classical',
				format: 'text',
				url: 'https://testingcf.jsdelivr.net/gh/ACL4SSR/ACL4SSR@master/Clash/BanProgramAD.list',
				action: 'REJECT',
				enabled: true
			},
			{
				id: 'ai',
				name: 'AI 服务 (OpenAI/Claude/Gemini)',
				behavior: 'domain',
				format: 'mrs',
				url: 'https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/category-ai-!cn.mrs',
				action: 'PROXY',
				enabled: true
			},
			{
				id: 'google',
				name: 'Google 服务',
				behavior: 'domain',
				format: 'mrs',
				url: 'https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/google.mrs',
				action: 'PROXY',
				enabled: true
			},
			{
				id: 'youtube',
				name: 'YouTube',
				behavior: 'domain',
				format: 'mrs',
				url: 'https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/youtube.mrs',
				action: 'PROXY',
				enabled: true
			},
			{
				id: 'telegram',
				name: 'Telegram 域名',
				behavior: 'domain',
				format: 'mrs',
				url: 'https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/telegram.mrs',
				action: 'PROXY',
				enabled: true
			},
			{
				id: 'telegram_ip',
				name: 'Telegram IP',
				behavior: 'ipcidr',
				format: 'mrs',
				url: 'https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geoip/telegram.mrs',
				action: 'PROXY',
				enabled: true
			},
			{
				id: 'github',
				name: 'GitHub',
				behavior: 'domain',
				format: 'mrs',
				url: 'https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/github.mrs',
				action: 'PROXY',
				enabled: true
			},
			{
				id: 'apple_cn',
				name: 'Apple 中国直连',
				behavior: 'domain',
				format: 'mrs',
				url: 'https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/apple-cn.mrs',
				action: 'DIRECT',
				enabled: true
			},
			{
				id: 'private',
				name: '局域网私有域名',
				behavior: 'domain',
				format: 'mrs',
				url: 'https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/private.mrs',
				action: 'DIRECT',
				enabled: true
			},
			{
				id: 'cn',
				name: '中国大陆域名',
				behavior: 'domain',
				format: 'mrs',
				url: 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/cn.mrs',
				action: 'DIRECT',
				enabled: true
			},
			{
				id: 'cn_ip',
				name: '中国大陆 IP',
				behavior: 'ipcidr',
				format: 'mrs',
				url: 'https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geoip/cn.mrs',
				action: 'DIRECT',
				enabled: true
			}
		],
		custom_rules: [],
		settings: {
			tproxy_enabled: true,
			tproxy_port: 7895,
			mixed_port: 7890,
			dns_port: 1053,
			api_port: 9095,
			mem_limit_mb: 36,
			block_quic: true,
			final_action: 'PROXY',
			bypass_lan_ips: []
		}
	};
}

function ensure_dirs() {
	fs.mkdir('/etc/liteproxy', 0o755);
	fs.mkdir(RULES_DIR, 0o755);
	fs.mkdir(RUN_DIR, 0o755);
}

function save_state(st) {
	ensure_dirs();
	let tmp = STATE_PATH + '.tmp';
	fs.writefile(tmp, sprintf('%.2J\n', st));
	fs.rename(tmp, STATE_PATH);
}

function load_state() {
	ensure_dirs();
	let def = default_state();
	let raw = fs.readfile(STATE_PATH);
	if (!raw) {
		save_state(def);
		return def;
	}
	let st = null;
	try {
		st = json(raw);
	} catch (e) {
		return def;
	}
	if (type(st) != 'object') return def;
	// Fill missing keys gracefully
	for (let k, v in def) {
		if (st[k] == null) st[k] = v;
	}
	for (let k, v in def.dns) {
		if (st.dns[k] == null) st.dns[k] = v;
	}
	for (let k, v in def.settings) {
		if (st.settings[k] == null) st.settings[k] = v;
	}
	return st;
}

function urldec(s) {
	if (s == null) return '';
	return replace(s + '', /%([0-9a-fA-F]{2})/g, function(m, h) {
		return chr(hex(h));
	});
}

function urldecode(s) {
	return urldec(s);
}

function b64decode_safe(s) {
	if (!s) return null;
	s = replace(trim(s), /[\r\n \t]/g, '');
	s = replace(s, /-/g, '+');
	s = replace(s, /_/g, '/');
	let rem = length(s) % 4;
	if (rem == 2) s += '==';
	else if (rem == 3) s += '=';
	else if (rem == 1) return null;
	try {
		return b64dec(s);
	} catch (e) {
		return null;
	}
}

function parse_query(qs) {
	let out = {};
	if (!qs) return out;
	for (let pair in split(qs, '&')) {
		if (!length(pair)) continue;
		let idx = index(pair, '=');
		if (idx < 0) {
			out[urldec(pair)] = '';
		} else {
			let k = urldec(substr(pair, 0, idx));
			let v = urldec(substr(pair, idx + 1));
			out[k] = v;
		}
	}
	return out;
}

function split_host_port(hp) {
	if (!hp) return null;
	// IPv6 [addr]:port
	let m6 = match(hp, /^\[([^\]]+)\]:(\d+)$/);
	if (m6) return { host: m6[1], port: +m6[2] };
	let idx = rindex(hp, ':');
	if (idx < 0) return null;
	let host = substr(hp, 0, idx);
	let port = +substr(hp, idx + 1);
	if (!length(host) || !(port > 0 && port <= 65535)) return null;
	return { host, port };
}

function parse_uri_parts(rest) {
	let frag = '';
	let hash_i = index(rest, '#');
	if (hash_i >= 0) {
		frag = urldec(substr(rest, hash_i + 1));
		rest = substr(rest, 0, hash_i);
	}
	let qs = '';
	let q_i = index(rest, '?');
	if (q_i >= 0) {
		qs = substr(rest, q_i + 1);
		rest = substr(rest, 0, q_i);
	}
	// Strip trailing path before query if present (e.g. host:port/?...)
	let slash_i = index(rest, '/');
	let path_part = '';
	if (slash_i >= 0) {
		path_part = substr(rest, slash_i);
		rest = substr(rest, 0, slash_i);
	}
	let userinfo = '';
	let hostport = rest;
	let at_i = rindex(rest, '@');
	if (at_i >= 0) {
		userinfo = substr(rest, 0, at_i);
		hostport = substr(rest, at_i + 1);
	}
	return {
		userinfo,
		hostport,
		path_part,
		params: parse_query(qs),
		name: trim(frag)
	};
}

function is_truthy(v) {
	if (v == null) return false;
	let s = lc(trim(v + ''));
	return (s == '1' || s == 'true' || s == 'yes' || s == 'on');
}

function split_csv(v) {
	let arr = [];
	if (!v) return arr;
	for (let item in split(v + '', ',')) {
		item = trim(item);
		if (length(item)) push(arr, item);
	}
	return arr;
}

let id_seq = 0;

function make_id(seed) {
	id_seq++;
	let h = 5381;
	for (let i = 0; i < length(seed); i++) {
		h = ((h * 33) + ord(seed, i)) & 0x7fffffff;
	}
	return sprintf('n_%08x_%x_%x', h, time() & 0xffff, id_seq);
}

function parse_uri(raw_line) {
	let line = trim(raw_line || '');
	if (!length(line)) return null;

	// 1. VLESS (supports TCP/Vision/WS/gRPC/HTTPUpgrade/XHTTP + TLS/Reality)
	if (substr(line, 0, 8) == 'vless://') {
		let p = parse_uri_parts(substr(line, 8));
		let hp = split_host_port(p.hostport);
		if (!hp || !length(p.userinfo)) return null;
		let q = p.params;
		let net = lc(q.type || q.net || 'tcp');
		if (net == 'raw') net = 'tcp';
		if (net == 'splithttp') net = 'xhttp';
		let sec = lc(q.security || 'none');

		let cfg = {
			name: length(p.name) ? p.name : `VLESS-${hp.host}:${hp.port}`,
			type: 'vless',
			server: hp.host,
			port: hp.port,
			uuid: urldec(p.userinfo),
			udp: true
		};

		if (q.flow && length(q.flow)) cfg.flow = q.flow;
		if (q.encryption && q.encryption != 'none' && length(q.encryption)) {
			cfg.encryption = q.encryption;
		}
		if (q['packet-encoding'] || q.packetEncoding) {
			cfg['packet-encoding'] = q['packet-encoding'] || q.packetEncoding;
		}

		let badge_parts = ['VLESS'];
		if (net != 'tcp') push(badge_parts, net == 'xhttp' ? 'xhttp' : uc(net));
		else if (cfg.flow) push(badge_parts, 'Vision');

		if (sec == 'tls' || sec == 'reality') {
			cfg.tls = true;
			if (q.sni || q.servername) cfg.servername = q.sni || q.servername;
			if (q.fp) cfg['client-fingerprint'] = q.fp;
			else if (sec == 'reality') cfg['client-fingerprint'] = 'chrome';
			if (q.alpn) {
				let alpn = split_csv(q.alpn);
				if (length(alpn)) cfg.alpn = alpn;
			}
			if (is_truthy(q.allowInsecure) || is_truthy(q.insecure)) {
				cfg['skip-cert-verify'] = true;
			}
			if (sec == 'reality') {
				let ropts = {};
				if (q.pbk) ropts['public-key'] = q.pbk;
				if (q.sid != null && length(q.sid)) ropts['short-id'] = q.sid;
				if (is_truthy(q['support-x25519mlkem768']) || is_truthy(q.support_x25519mlkem768) || (q.pqv && length(q.pqv))) {
					ropts['support-x25519mlkem768'] = true;
				}
				cfg['reality-opts'] = ropts;
				push(badge_parts, 'Reality');
			} else {
				push(badge_parts, 'TLS');
			}
		}

		if (net == 'xhttp') {
			cfg.network = 'xhttp';
			let xopts = {};
			xopts.path = (q.path && length(q.path)) ? q.path : '/';
			if (q.host && length(q.host)) xopts.host = q.host;
			if (q.mode && length(q.mode)) xopts.mode = q.mode;
			if (q.extra && length(q.extra)) {
				try {
					let ex = json(q.extra);
					if (type(ex) == 'object') {
						if (ex.noGRPCHeader != null) xopts['no-grpc-header'] = !!ex.noGRPCHeader;
						if (ex.xPaddingBytes != null) xopts['x-padding-bytes'] = ex.xPaddingBytes + '';
						if (ex.scMaxEachPostBytes != null) xopts['sc-max-each-post-bytes'] = ex.scMaxEachPostBytes;
						if (ex.scMinPostsIntervalMs != null) xopts['sc-min-posts-interval-ms'] = ex.scMinPostsIntervalMs;
						if (ex.reuseSettings != null) xopts['reuse-settings'] = ex.reuseSettings;
						if (ex.downloadSettings != null) xopts['download-settings'] = ex.downloadSettings;
						if (ex.headers != null) xopts.headers = ex.headers;
					}
				} catch (e) {}
			}
			cfg['xhttp-opts'] = xopts;
		} else if (net == 'ws' || net == 'httpupgrade') {
			cfg.network = 'ws';
			let wopts = {
				path: (q.path && length(q.path)) ? q.path : '/'
			};
			if (q.host && length(q.host)) wopts.headers = { Host: q.host };
			if (net == 'httpupgrade') wopts['v2ray-http-upgrade'] = true;
			cfg['ws-opts'] = wopts;
		} else if (net == 'grpc') {
			cfg.network = 'grpc';
			cfg['grpc-opts'] = {
				'grpc-service-name': q.serviceName || q.path || ''
			};
		} else if (net == 'h2' || net == 'http') {
			cfg.network = net;
			let hopts = {};
			if (q.path) hopts.path = q.path;
			if (q.host) hopts.host = split_csv(q.host);
			cfg[net == 'h2' ? 'h2-opts' : 'http-opts'] = hopts;
		}

		return {
			id: make_id(line),
			name: cfg.name,
			type: 'vless',
			badge: join('·', badge_parts),
			server: cfg.server,
			port: cfg.port,
			raw: line,
			config: cfg,
			delay: null
		};
	}

	// 2. VMESS (v2rayN base64 JSON)
	if (substr(line, 0, 8) == 'vmess://') {
		let dec = b64decode_safe(substr(line, 8));
		if (!dec) return null;
		let v = null;
		try { v = json(dec); } catch (e) { return null; }
		if (type(v) != 'object' || !v.add || !v.id) return null;
		let port = +v.port;
		if (!(port > 0 && port <= 65535)) return null;
		let net = lc(v.net || 'tcp');
		let tls = (lc((v.tls || '') + '') == 'tls' || is_truthy(v.tls));
		let cfg = {
			name: (v.ps && length(trim(v.ps + ''))) ? trim(v.ps + '') : `VMess-${v.add}:${port}`,
			type: 'vmess',
			server: v.add + '',
			port: port,
			uuid: v.id + '',
			alterId: +(v.aid || 0),
			cipher: (v.scy && length(v.scy + '')) ? (v.scy + '') : 'auto',
			udp: true
		};
		let badge_parts = ['VMess'];
		if (net != 'tcp') push(badge_parts, uc(net));
		if (tls) {
			cfg.tls = true;
			if (v.sni && length(v.sni + '')) cfg.servername = v.sni + '';
			else if (v.host && length(v.host + '')) cfg.servername = v.host + '';
			if (v.fp && length(v.fp + '')) cfg['client-fingerprint'] = v.fp + '';
			if (v.alpn && length(v.alpn + '')) cfg.alpn = split_csv(v.alpn);
			push(badge_parts, 'TLS');
		}
		if (net == 'ws' || net == 'httpupgrade') {
			cfg.network = 'ws';
			let wopts = { path: (v.path && length(v.path + '')) ? (v.path + '') : '/' };
			if (v.host && length(v.host + '')) wopts.headers = { Host: v.host + '' };
			if (net == 'httpupgrade') wopts['v2ray-http-upgrade'] = true;
			cfg['ws-opts'] = wopts;
		} else if (net == 'grpc') {
			cfg.network = 'grpc';
			cfg['grpc-opts'] = { 'grpc-service-name': (v.path || '') + '' };
		} else if (net == 'h2') {
			cfg.network = 'h2';
			cfg['h2-opts'] = {
				path: (v.path || '/') + '',
				host: split_csv(v.host || '')
			};
		}
		return {
			id: make_id(line),
			name: cfg.name,
			type: 'vmess',
			badge: join('·', badge_parts),
			server: cfg.server,
			port: cfg.port,
			raw: line,
			config: cfg,
			delay: null
		};
	}

	// 3. TROJAN
	if (substr(line, 0, 9) == 'trojan://') {
		let p = parse_uri_parts(substr(line, 9));
		let hp = split_host_port(p.hostport);
		if (!hp || !length(p.userinfo)) return null;
		let q = p.params;
		let net = lc(q.type || 'tcp');
		let cfg = {
			name: length(p.name) ? p.name : `Trojan-${hp.host}:${hp.port}`,
			type: 'trojan',
			server: hp.host,
			port: hp.port,
			password: urldec(p.userinfo),
			udp: true
		};
		if (q.sni || q.peer) cfg.sni = q.sni || q.peer;
		if (q.fp) cfg['client-fingerprint'] = q.fp;
		if (q.alpn) {
			let alpn = split_csv(q.alpn);
			if (length(alpn)) cfg.alpn = alpn;
		}
		if (is_truthy(q.allowInsecure) || is_truthy(q.insecure)) cfg['skip-cert-verify'] = true;
		let badge_parts = ['Trojan'];
		if (net == 'ws') {
			cfg.network = 'ws';
			let wopts = { path: q.path || '/' };
			if (q.host) wopts.headers = { Host: q.host };
			cfg['ws-opts'] = wopts;
			push(badge_parts, 'WS');
		} else if (net == 'grpc') {
			cfg.network = 'grpc';
			cfg['grpc-opts'] = { 'grpc-service-name': q.serviceName || q.path || '' };
			push(badge_parts, 'gRPC');
		}
		return {
			id: make_id(line),
			name: cfg.name,
			type: 'trojan',
			badge: join('·', badge_parts),
			server: cfg.server,
			port: cfg.port,
			raw: line,
			config: cfg,
			delay: null
		};
	}

	// 4. SHADOWSOCKS (SIP002 & Legacy)
	if (substr(line, 0, 5) == 'ss://') {
		let p = parse_uri_parts(substr(line, 5));
		let method = '', password = '', host = '', port = 0;
		if (length(p.userinfo)) {
			let hp = split_host_port(p.hostport);
			if (!hp) return null;
			host = hp.host; port = hp.port;
			let ui = urldec(p.userinfo);
			if (index(ui, ':') < 0) {
				let dec = b64decode_safe(ui);
				if (dec) ui = dec;
			}
			let ci = index(ui, ':');
			if (ci < 0) return null;
			method = substr(ui, 0, ci);
			password = substr(ui, ci + 1);
		} else {
			let dec = b64decode_safe(p.hostport);
			if (!dec) return null;
			let ai = rindex(dec, '@');
			if (ai < 0) return null;
			let hp = split_host_port(substr(dec, ai + 1));
			if (!hp) return null;
			host = hp.host; port = hp.port;
			let ui = substr(dec, 0, ai);
			let ci = index(ui, ':');
			if (ci < 0) return null;
			method = substr(ui, 0, ci);
			password = substr(ui, ci + 1);
		}
		let cfg = {
			name: length(p.name) ? p.name : `SS-${host}:${port}`,
			type: 'ss',
			server: host,
			port: port,
			cipher: method,
			password: password,
			udp: true
		};
		return {
			id: make_id(line),
			name: cfg.name,
			type: 'ss',
			badge: 'SS',
			server: cfg.server,
			port: cfg.port,
			raw: line,
			config: cfg,
			delay: null
		};
	}

	// 5. HYSTERIA2 (hysteria2:// or hy2://)
	if (substr(line, 0, 12) == 'hysteria2://' || substr(line, 0, 6) == 'hy2://') {
		let prefix_len = (substr(line, 0, 6) == 'hy2://') ? 6 : 12;
		let p = parse_uri_parts(substr(line, prefix_len));
		let hp = split_host_port(p.hostport);
		if (!hp || !length(p.userinfo)) return null;
		let q = p.params;
		let cfg = {
			name: length(p.name) ? p.name : `Hy2-${hp.host}:${hp.port}`,
			type: 'hysteria2',
			server: hp.host,
			port: hp.port,
			password: urldec(p.userinfo)
		};
		if (q.sni) cfg.sni = q.sni;
		if (is_truthy(q.insecure) || is_truthy(q.allowInsecure)) cfg['skip-cert-verify'] = true;
		if (q.obfs && q.obfs != 'none') {
			cfg.obfs = q.obfs;
			if (q['obfs-password']) cfg['obfs-password'] = q['obfs-password'];
		}
		if (q.mport) cfg.ports = q.mport;
		if (q.pinSHA256) cfg.fingerprint = q.pinSHA256;
		return {
			id: make_id(line),
			name: cfg.name,
			type: 'hysteria2',
			badge: 'Hysteria2',
			server: cfg.server,
			port: cfg.port,
			raw: line,
			config: cfg,
			delay: null
		};
	}

	// 6. TUIC
	if (substr(line, 0, 7) == 'tuic://') {
		let p = parse_uri_parts(substr(line, 7));
		let hp = split_host_port(p.hostport);
		if (!hp || !length(p.userinfo)) return null;
		let ui = urldec(p.userinfo);
		let ci = index(ui, ':');
		if (ci < 0) return null;
		let q = p.params;
		let cfg = {
			name: length(p.name) ? p.name : `TUIC-${hp.host}:${hp.port}`,
			type: 'tuic',
			server: hp.host,
			port: hp.port,
			uuid: substr(ui, 0, ci),
			password: substr(ui, ci + 1)
		};
		if (q.sni) cfg.sni = q.sni;
		if (q.alpn) cfg.alpn = split_csv(q.alpn);
		if (q.congestion_control) cfg['congestion-controller'] = q.congestion_control;
		if (q.udp_relay_mode) cfg['udp-relay-mode'] = q.udp_relay_mode;
		if (is_truthy(q.allow_insecure) || is_truthy(q.insecure)) cfg['skip-cert-verify'] = true;
		return {
			id: make_id(line),
			name: cfg.name,
			type: 'tuic',
			badge: 'TUIC',
			server: cfg.server,
			port: cfg.port,
			raw: line,
			config: cfg,
			delay: null
		};
	}

	// 7. ANYTLS
	if (substr(line, 0, 9) == 'anytls://') {
		let p = parse_uri_parts(substr(line, 9));
		let hp = split_host_port(p.hostport);
		if (!hp || !length(p.userinfo)) return null;
		let q = p.params;
		let cfg = {
			name: length(p.name) ? p.name : `AnyTLS-${hp.host}:${hp.port}`,
			type: 'anytls',
			server: hp.host,
			port: hp.port,
			password: urldec(p.userinfo),
			udp: true
		};
		if (q.sni) cfg.sni = q.sni;
		if (q.fp) cfg['client-fingerprint'] = q.fp;
		if (q.alpn) cfg.alpn = split_csv(q.alpn);
		if (is_truthy(q.insecure) || is_truthy(q.allowInsecure)) cfg['skip-cert-verify'] = true;
		return {
			id: make_id(line),
			name: cfg.name,
			type: 'anytls',
			badge: 'AnyTLS',
			server: cfg.server,
			port: cfg.port,
			raw: line,
			config: cfg,
			delay: null
		};
	}

	// 8. SOCKS5
	if (substr(line, 0, 8) == 'socks://' || substr(line, 0, 9) == 'socks5://') {
		let plen = (substr(line, 0, 9) == 'socks5://') ? 9 : 8;
		let p = parse_uri_parts(substr(line, plen));
		let hp = split_host_port(p.hostport);
		if (!hp) return null;
		let cfg = {
			name: length(p.name) ? p.name : `SOCKS5-${hp.host}:${hp.port}`,
			type: 'socks5',
			server: hp.host,
			port: hp.port,
			udp: true
		};
		if (length(p.userinfo)) {
			let ui = urldec(p.userinfo);
			if (index(ui, ':') < 0) {
				let dec = b64decode_safe(ui);
				if (dec && index(dec, ':') >= 0) ui = dec;
			}
			let ci = index(ui, ':');
			if (ci >= 0) {
				cfg.username = substr(ui, 0, ci);
				cfg.password = substr(ui, ci + 1);
			}
		}
		return {
			id: make_id(line),
			name: cfg.name,
			type: 'socks5',
			badge: 'SOCKS5',
			server: cfg.server,
			port: cfg.port,
			raw: line,
			config: cfg,
			delay: null
		};
	}

	return null;
}

function parse_nodes_bulk(text, sub_id) {
	if (!text) return [];
	let trimmed = trim(text);
	// If there is no "://" in text, try base64 decoding (subscription payload)
	if (index(trimmed, '://') < 0) {
		let dec = b64decode_safe(trimmed);
		if (dec && index(dec, '://') >= 0) {
			trimmed = dec;
		}
	}
	let results = [];
	for (let line in split(trimmed, /\r?\n/)) {
		line = trim(line);
		if (!length(line) || substr(line, 0, 1) == '#') continue;
		let node = parse_uri(line);
		if (node) {
			if (sub_id) node.sub_id = sub_id;
			push(results, node);
		}
	}
	return results;
}

function dedupe_node_names(nodes) {
	let used = {};
	for (let n in nodes) {
		let base = trim((n.name || 'Node') + '');
		if (!length(base)) base = 'Node';
		// Avoid reserved proxy-group names
		if (base == 'DIRECT' || base == 'REJECT' || base == 'PROXY' || base == 'GLOBAL') {
			base = base + '_node';
		}
		let name = base;
		let idx = 2;
		while (used[name]) {
			name = `${base} (${idx})`;
			idx++;
		}
		used[name] = true;
		n.name = name;
		if (n.config) n.config.name = name;
	}
}

function make_presets(preset_id) {
	const B = 'https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo';
	if (preset_id == 'blacklist_min') {
		return {
			final_action: 'DIRECT',
			rulesets: [
				{ id: 'ai', name: 'AI 服务 (OpenAI/Claude/Gemini)', behavior: 'domain', format: 'mrs', url: `${B}/geosite/category-ai-!cn.mrs`, action: 'PROXY', enabled: true },
				{ id: 'google', name: 'Google 服务', behavior: 'domain', format: 'mrs', url: `${B}/geosite/google.mrs`, action: 'PROXY', enabled: true },
				{ id: 'youtube', name: 'YouTube', behavior: 'domain', format: 'mrs', url: `${B}/geosite/youtube.mrs`, action: 'PROXY', enabled: true },
				{ id: 'telegram', name: 'Telegram 域名', behavior: 'domain', format: 'mrs', url: `${B}/geosite/telegram.mrs`, action: 'PROXY', enabled: true },
				{ id: 'telegram_ip', name: 'Telegram IP', behavior: 'ipcidr', format: 'mrs', url: `${B}/geoip/telegram.mrs`, action: 'PROXY', enabled: true },
				{ id: 'github', name: 'GitHub', behavior: 'domain', format: 'mrs', url: `${B}/geosite/github.mrs`, action: 'PROXY', enabled: true },
				{ id: 'twitter', name: 'Twitter / X', behavior: 'domain', format: 'mrs', url: `${B}/geosite/twitter.mrs`, action: 'PROXY', enabled: true }
			]
		};
	}
	if (preset_id == 'media_adblock') {
		return {
			final_action: 'PROXY',
			rulesets: [
				{ id: 'ads', name: '广告拦截 (Ads)', behavior: 'domain', format: 'mrs', url: `${B}/geosite/category-ads-all.mrs`, action: 'REJECT', enabled: true },
				{ id: 'ai', name: 'AI 服务 (OpenAI/Claude/Gemini)', behavior: 'domain', format: 'mrs', url: `${B}/geosite/category-ai-!cn.mrs`, action: 'PROXY', enabled: true },
				{ id: 'google', name: 'Google 服务', behavior: 'domain', format: 'mrs', url: `${B}/geosite/google.mrs`, action: 'PROXY', enabled: true },
				{ id: 'youtube', name: 'YouTube', behavior: 'domain', format: 'mrs', url: `${B}/geosite/youtube.mrs`, action: 'PROXY', enabled: true },
				{ id: 'netflix', name: 'Netflix', behavior: 'domain', format: 'mrs', url: `${B}/geosite/netflix.mrs`, action: 'PROXY', enabled: true },
				{ id: 'disney', name: 'Disney+', behavior: 'domain', format: 'mrs', url: `${B}/geosite/disney.mrs`, action: 'PROXY', enabled: true },
				{ id: 'tiktok', name: 'TikTok', behavior: 'domain', format: 'mrs', url: `${B}/geosite/tiktok.mrs`, action: 'PROXY', enabled: true },
				{ id: 'spotify', name: 'Spotify', behavior: 'domain', format: 'mrs', url: `${B}/geosite/spotify.mrs`, action: 'PROXY', enabled: true },
				{ id: 'twitter', name: 'Twitter / X', behavior: 'domain', format: 'mrs', url: `${B}/geosite/twitter.mrs`, action: 'PROXY', enabled: true },
				{ id: 'discord', name: 'Discord', behavior: 'domain', format: 'mrs', url: `${B}/geosite/discord.mrs`, action: 'PROXY', enabled: true },
				{ id: 'telegram', name: 'Telegram 域名', behavior: 'domain', format: 'mrs', url: `${B}/geosite/telegram.mrs`, action: 'PROXY', enabled: true },
				{ id: 'telegram_ip', name: 'Telegram IP', behavior: 'ipcidr', format: 'mrs', url: `${B}/geoip/telegram.mrs`, action: 'PROXY', enabled: true },
				{ id: 'github', name: 'GitHub', behavior: 'domain', format: 'mrs', url: `${B}/geosite/github.mrs`, action: 'PROXY', enabled: true },
				{ id: 'apple_cn', name: 'Apple 中国直连', behavior: 'domain', format: 'mrs', url: `${B}/geosite/apple-cn.mrs`, action: 'DIRECT', enabled: true },
				{ id: 'private', name: '局域网私有域名', behavior: 'domain', format: 'mrs', url: `${B}/geosite/private.mrs`, action: 'DIRECT', enabled: true },
				{ id: 'cn', name: '中国大陆域名', behavior: 'domain', format: 'mrs', url: `${B}/geosite/cn.mrs`, action: 'DIRECT', enabled: true },
				{ id: 'cn_ip', name: '中国大陆 IP', behavior: 'ipcidr', format: 'mrs', url: `${B}/geoip/cn.mrs`, action: 'DIRECT', enabled: true }
			]
		};
	}
	return {
		final_action: 'PROXY',
		rulesets: default_state().rulesets
	};
}

function normalize_github_url(url) {
	url = trim(url || '');
	let m1 = match(url, /^https?:\/\/github\.com\/([^\/]+)\/([^\/]+)\/blob\/([^\/]+)\/(.+)$/);
	if (m1) {
		return {
			mirror: `https://testingcf.jsdelivr.net/gh/${m1[1]}/${m1[2]}@${m1[3]}/${m1[4]}`,
			ghproxy: `https://ghfast.top/https://raw.githubusercontent.com/${m1[1]}/${m1[2]}/${m1[3]}/${m1[4]}`,
			raw: `https://raw.githubusercontent.com/${m1[1]}/${m1[2]}/${m1[3]}/${m1[4]}`
		};
	}
	let m2 = match(url, /^https?:\/\/raw\.githubusercontent\.com\/([^\/]+)\/([^\/]+)\/([^\/]+)\/(.+)$/);
	if (m2) {
		return {
			mirror: `https://testingcf.jsdelivr.net/gh/${m2[1]}/${m2[2]}@${m2[3]}/${m2[4]}`,
			ghproxy: `https://ghfast.top/${url}`,
			raw: url
		};
	}
	return { mirror: url, ghproxy: url, raw: url };
}

function parse_shadowrocket_rules(text, default_action) {
	const VALID_TYPES = {
		'DOMAIN': true,
		'DOMAIN-SUFFIX': true,
		'DOMAIN-KEYWORD': true,
		'IP-CIDR': true,
		'IP-CIDR6': true,
		'DST-PORT': true
	};
	let rules = [];
	let def_act = (default_action == 'DIRECT' || default_action == 'REJECT' || (default_action && substr(default_action, 0, 5) == 'NODE:')) ? default_action : 'PROXY';
	let in_section = '';
	for (let line in split(text || '', /\r?\n/)) {
		line = trim(line);
		if (!length(line)) continue;
		if (substr(line, 0, 1) == '#' || substr(line, 0, 2) == '//' || substr(line, 0, 1) == ';') continue;
		if (substr(line, 0, 1) == '[') {
			in_section = lc(line);
			continue;
		}
		if (length(in_section) && in_section != '[rule]' && in_section != '[rules]') continue;
		// Strip inline comment
		let hash = index(line, '#');
		let comment = '';
		if (hash > 0) {
			comment = trim(substr(line, hash + 1));
			line = trim(substr(line, 0, hash));
		}
		let parts = split(line, ',');
		if (length(parts) < 2) continue;
		let rtype = uc(trim(parts[0]));
		let rval = trim(parts[1]);
		if (!VALID_TYPES[rtype] || !length(rval)) continue;
		let ract = def_act;
		if (length(parts) >= 3) {
			let p3 = uc(trim(parts[2]));
			if (p3 != 'NO-RESOLVE') {
				if (index(p3, 'REJECT') >= 0) ract = 'REJECT';
				else if (p3 == 'DIRECT') ract = 'DIRECT';
				else ract = 'PROXY';
			}
		}
		push(rules, {
			enabled: true,
			type: rtype,
			value: rval,
			action: ract,
			comment: comment
		});
	}
	return rules;
}

function generate_config(st) {
	ensure_dirs();
	dedupe_node_names(st.nodes);

	let s = st.settings;
	let d = st.dns;
	let proxies = [];
	let proxy_names = [];
	let node_name_by_id = {};
	let node_exists_by_name = {};
	let selected_name = null;

	for (let n in st.nodes) {
		if (n.config) {
			push(proxies, n.config);
			node_name_by_id[n.id] = n.name;
			node_exists_by_name[n.name] = true;
			if (n.id == st.selected) selected_name = n.name;
		}
	}

	function resolve_action(act) {
		if (!act || act == 'PROXY') return 'PROXY';
		if (act == 'DIRECT' || act == 'REJECT') return act;
		if (substr(act, 0, 5) == 'NODE:') {
			let nid = substr(act, 5);
			if (node_name_by_id[nid]) return node_name_by_id[nid];
			return 'PROXY';
		}
		if (node_exists_by_name[act]) return act;
		return 'PROXY';
	}
	if (selected_name) push(proxy_names, selected_name);
	for (let n in st.nodes) {
		if (n.config && n.name != selected_name) {
			push(proxy_names, n.name);
		}
	}
	push(proxy_names, 'DIRECT');

	// Clean DNS arrays
	let direct_dns = length(d.direct_dns) ? d.direct_dns : ['223.5.5.5', '119.29.29.29'];
	let proxy_dns = length(d.proxy_dns) ? d.proxy_dns : ['https://1.1.1.1/dns-query', 'https://8.8.8.8/dns-query'];
	// default-nameserver must be plain IP DNS so mihomo can resolve DoH hostnames
	let default_ns = [];
	for (let item in direct_dns) {
		if (match(item, /^\d+\.\d+\.\d+\.\d+(:\d+)?$/)) push(default_ns, item);
	}
	if (!length(default_ns)) default_ns = ['223.5.5.5', '119.29.29.29'];

	// Build rule-providers & rules
	let rule_providers = {};
	let rules = [
		'IP-CIDR,127.0.0.0/8,DIRECT,no-resolve',
		'IP-CIDR,10.0.0.0/8,DIRECT,no-resolve',
		'IP-CIDR,172.16.0.0/12,DIRECT,no-resolve',
		'IP-CIDR,192.168.0.0/16,DIRECT,no-resolve',
		'IP-CIDR,100.64.0.0/10,DIRECT,no-resolve',
		'IP-CIDR,224.0.0.0/4,DIRECT,no-resolve'
	];

	// Custom rules first (highest priority, like Shadowrocket)
	for (let cr in st.custom_rules) {
		if (!cr.enabled) continue;
		if (!cr.type || !cr.value || !cr.action) continue;
		let target = resolve_action(cr.action);
		let line = `${cr.type},${cr.value},${target}`;
		if (cr.type == 'IP-CIDR' || cr.type == 'IP-CIDR6') line += ',no-resolve';
		push(rules, line);
	}

	let has_cn_rs = false;
	let has_priv_rs = false;
	let has_apple_cn_rs = false;
	for (let rs in st.rulesets) {
		if (!rs.enabled || !rs.id || !rs.url) continue;
		let ext = (rs.format == 'yaml' || rs.format == 'text') ? rs.format : 'mrs';
		let rpath = `${RULES_DIR}/${rs.id}.${ext}`;
		rule_providers[rs.id] = {
			type: 'http',
			behavior: rs.behavior || 'domain',
			format: ext,
			url: rs.url,
			path: rpath,
			interval: 86400
		};
		let target = resolve_action(rs.action || 'PROXY');
		let rline = `RULE-SET,${rs.id},${target}`;
		if (rs.behavior == 'ipcidr') rline += ',no-resolve';
		push(rules, rline);
		if (rs.id == 'cn' && rs.behavior == 'domain' && target == 'DIRECT') has_cn_rs = true;
		if (rs.id == 'private' && rs.behavior == 'domain' && target == 'DIRECT') has_priv_rs = true;
		if (rs.id == 'apple_cn' && rs.behavior == 'domain' && target == 'DIRECT') has_apple_cn_rs = true;
	}

	let final_act = resolve_action(s.final_action || 'PROXY');
	push(rules, `MATCH,${final_act}`);

	let ns_policy = {};
	if (has_priv_rs) ns_policy['rule-set:private'] = direct_dns;
	if (has_cn_rs) ns_policy['rule-set:cn'] = direct_dns;
	if (has_apple_cn_rs) ns_policy['rule-set:apple_cn'] = direct_dns;

	// In rule mode, bypass Fake-IP for CN/private domains so real China IPs hit kernel @cn_ip bypass & HW offload!
	let fif = [];
	if (st.mode == 'rule') {
		if (has_priv_rs) push(fif, 'rule-set:private');
		if (has_cn_rs) push(fif, 'rule-set:cn');
		if (has_apple_cn_rs) push(fif, 'rule-set:apple_cn');
	}
	for (let fitem in (d.fake_ip_filter || ['*.lan', '*.local'])) {
		push(fif, fitem);
	}

	let dns_cfg = {
		enable: true,
		listen: `:${s.dns_port || 1053}`,
		ipv6: !!d.ipv6,
		'enhanced-mode': (d.enhanced_mode == 'redir-host') ? 'redir-host' : 'fake-ip',
		'fake-ip-range': '198.18.0.1/16',
		'fake-ip-filter': fif,
		'default-nameserver': default_ns,
		'proxy-server-nameserver': direct_dns,
		'direct-nameserver': direct_dns,
		nameserver: proxy_dns,
		'respect-rules': false
	};
	if (length(keys(ns_policy))) {
		dns_cfg['nameserver-policy'] = ns_policy;
	}

	let mihomo_cfg = {
		'mixed-port': s.mixed_port || 7890,
		'tproxy-port': s.tproxy_port || 7895,
		'allow-lan': true,
		mode: (st.mode == 'global' || st.mode == 'direct') ? st.mode : 'rule',
		'log-level': 'warning',
		ipv6: true,
		'routing-mark': 255,
		'unified-delay': true,
		'tcp-concurrent': true,
		'keep-alive-interval': 30,
		'geodata-loader': 'memconservative',
		'find-process-mode': 'off',
		'external-controller': `127.0.0.1:${s.api_port || 9095}`,
		profile: {
			'store-selected': false,
			'store-fake-ip': false
		},
		dns: dns_cfg,
		proxies: proxies,
		'proxy-groups': [
			{
				name: 'PROXY',
				type: 'select',
				proxies: proxy_names
			}
		],
		rules: rules
	};

	if (length(keys(rule_providers))) {
		mihomo_cfg['rule-providers'] = rule_providers;
	}

	fs.writefile(CONFIG_PATH, sprintf('%.2J\n', mihomo_cfg));

	// Write env.sh for init.d and tproxy.sh
	let bypass_list = [];
	for (let ip in (s.bypass_lan_ips || [])) {
		ip = trim(ip + '');
		if (match(ip, /^\d+\.\d+\.\d+\.\d+(\/\d+)?$/)) push(bypass_list, ip);
	}
	let env_txt = [
		`TPROXY_ENABLED=${s.tproxy_enabled ? 1 : 0}`,
		`TPROXY_PORT=${s.tproxy_port || 7895}`,
		`MIXED_PORT=${s.mixed_port || 7890}`,
		`DNS_HIJACK=${d.hijack ? 1 : 0}`,
		`DNS_PORT=${s.dns_port || 1053}`,
		`API_PORT=${s.api_port || 9095}`,
		`MEM_LIMIT_MB=${s.mem_limit_mb || 36}`,
		`BLOCK_QUIC=${(s.block_quic && st.mode != 'direct') ? 1 : 0}`,
		`BYPASS_IPS="${join(', ', bypass_list)}"`,
		`IPV6_ENABLE=${d.ipv6 ? 1 : 0}`,
		`PROXY_MODE=${st.mode || 'rule'}`,
		`BYPASS_CN=${(st.mode == 'rule' && has_cn_rs) ? 1 : 0}`
	];
	fs.writefile(ENV_PATH, join('\n', env_txt) + '\n');

	return mihomo_cfg;
}

function detect_mihomo_arch() {
	let p = fs.popen('uname -m 2>/dev/null');
	let m = p ? trim(p.read('all') || '') : '';
	if (p) p.close();
	if (m == 'aarch64' || m == 'arm64') return 'linux-arm64';
	if (m == 'x86_64' || m == 'amd64') return 'linux-amd64-compatible';
	if (substr(m, 0, 5) == 'armv7') return 'linux-armv7';
	if (substr(m, 0, 5) == 'armv6') return 'linux-armv6';
	if (m == 'mipsel' || m == 'mipsle') return 'linux-mipsle-softfloat';
	if (m == 'mips') return 'linux-mips-softfloat';
	if (m == 'riscv64') return 'linux-riscv64';
	return 'linux-arm64';
}

function get_runtime_info(st) {
	let pid = null;
	let rss_kb = 0;
	let p = fs.popen('pidof mihomo-lite 2>/dev/null');
	if (p) {
		let out = trim(p.read('all') || '');
		p.close();
		if (length(out)) {
			pid = +(split(out, /\s+/)[0]);
		}
	}
	if (pid) {
		let status = fs.readfile(`/proc/${pid}/status`) || '';
		let m = match(status, /VmRSS:\s+(\d+)\s+kB/);
		if (m) rss_kb = +m[1];
	}
	let nft_active = false;
	let np = fs.popen('nft list table inet liteproxy 2>/dev/null');
	if (np) {
		let nout = np.read('all') || '';
		np.close();
		if (index(nout, 'table inet liteproxy') >= 0) nft_active = true;
	}
	let connections = 0;
	let api_port = st.settings.api_port || 9095;
	if (pid) {
		let cp = fs.popen(`curl -s --connect-timeout 1 --max-time 2 http://127.0.0.1:${api_port}/connections 2>/dev/null`);
		if (cp) {
			let cout = cp.read('all') || '';
			cp.close();
			try {
				let cobj = json(cout);
				if (cobj && type(cobj.connections) == 'array') {
					connections = length(cobj.connections);
				}
			} catch (e) {}
		}
	}
	// Check cached rule file sizes
	let rule_sizes = {};
	for (let rs in st.rulesets) {
		let ext = (rs.format == 'yaml' || rs.format == 'text') ? rs.format : 'mrs';
		let st_f = fs.stat(`${RULES_DIR}/${rs.id}.${ext}`);
		rule_sizes[rs.id] = st_f ? st_f.size : 0;
	}

	let core_ver = '未安装';
	let vp = fs.popen(`${MIHOMO_BIN} -v 2>/dev/null | head -n 1`);
	if (vp) {
		let vout = trim(vp.read('all') || '');
		vp.close();
		if (length(vout)) core_ver = vout;
	}

	let overlay_free_mb = 0;
	let dfp = fs.popen("df -m /overlay 2>/dev/null | awk 'NR==2{print $4}'");
	if (dfp) {
		let dfout = trim(dfp.read('all') || '');
		dfp.close();
		if (length(dfout)) overlay_free_mb = +dfout;
	}

	return {
		running: pid != null,
		pid: pid || 0,
		rss_mb: pid ? +(sprintf('%.1f', rss_kb / 1024.0)) : 0,
		nft_active: nft_active,
		connections: connections,
		rule_sizes: rule_sizes,
		core_version: core_ver,
		core_arch: detect_mihomo_arch(),
		overlay_free_mb: overlay_free_mb
	};
}

export {
	PATHS,
	default_state,
	ensure_dirs,
	load_state,
	save_state,
	urldecode,
	b64decode_safe,
	parse_uri,
	parse_nodes_bulk,
	dedupe_node_names,
	make_presets,
	normalize_github_url,
	parse_shadowrocket_rules,
	generate_config,
	detect_mihomo_arch,
	get_runtime_info
};
