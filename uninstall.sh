#!/bin/sh
set -e

echo "[INFO] 正在停止 LiteProxy 并清理 nftables 规则..."
if [ -x /etc/init.d/liteproxy ]; then
	/etc/init.d/liteproxy stop || true
	/etc/init.d/liteproxy disable || true
fi
if [ -x /usr/libexec/liteproxy/tproxy.sh ]; then
	/usr/libexec/liteproxy/tproxy.sh stop || true
fi

rm -f /etc/init.d/liteproxy \
	/usr/share/rpcd/ucode/luci.liteproxy \
	/usr/share/luci/menu.d/luci-app-liteproxy.json \
	/usr/share/rpcd/acl.d/luci-app-liteproxy.json \
	/www/luci-static/resources/view/liteproxy.js
rm -rf /usr/libexec/liteproxy /var/run/liteproxy

if [ "$1" = "--purge" ]; then
	rm -rf /etc/liteproxy /usr/bin/mihomo-lite
	echo "[INFO] 已连同配置文件与内核一并删除。"
else
	echo "[INFO] 已保留你的配置目录 /etc/liteproxy 与内核 /usr/bin/mihomo-lite（如需彻底清除请加 --purge 参数）。"
fi

rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache/*
/etc/init.d/rpcd restart
echo "[OK] LiteProxy 已卸载完成。"
