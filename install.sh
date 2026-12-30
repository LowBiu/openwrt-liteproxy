#!/bin/sh
set -e

REPO="LowBiu/openwrt-liteproxy"
BRANCH="main"
RAW_BASE="https://testingcf.jsdelivr.net/gh/${REPO}@${BRANCH}"
FALLBACK_BASE="https://raw.githubusercontent.com/${REPO}/${BRANCH}"

echo "=========================================="
echo "  LiteProxy for OpenWrt (LuCI + mihomo)"
echo "=========================================="

# Check OpenWrt environment
for cmd in ucode nft curl; do
	if ! command -v "$cmd" >/dev/null 2>&1; then
		echo "[ERROR] 缺少依赖命令: $cmd（请先通过 opkg 安装）"
		exit 1
	fi
done

# Locate or check mihomo binary
if [ ! -x /usr/bin/mihomo-lite ]; then
	if [ -x /usr/bin/mihomo ]; then
		ln -sf /usr/bin/mihomo /usr/bin/mihomo-lite
		echo "[INFO] 已关联现有内核 /usr/bin/mihomo -> /usr/bin/mihomo-lite"
	elif [ -x /etc/openclash/core/clash_meta ]; then
		cp -f /etc/openclash/core/clash_meta /usr/bin/mihomo-lite
		chmod 755 /usr/bin/mihomo-lite
		echo "[INFO] 已复制现有内核 /etc/openclash/core/clash_meta -> /usr/bin/mihomo-lite"
	else
		echo "[WARN] 未检测到 mihomo 内核，请将对应架构的 mihomo 二进制文件放置到 /usr/bin/mihomo-lite 并赋予可执行权限 (chmod +x)"
	fi
fi

mkdir -p /etc/liteproxy/rules /var/run/liteproxy /etc/init.d \
	/usr/libexec/liteproxy /usr/share/rpcd/ucode /usr/share/rpcd/acl.d \
	/usr/share/luci/menu.d /www/luci-static/resources/view

# Support both local repo install and remote curl | sh install
SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" 2>/dev/null && pwd || true)"
if [ -n "$SCRIPT_DIR" ] && [ -d "$SCRIPT_DIR/root/usr/libexec/liteproxy" ]; then
	echo "[INFO] 检测到本地仓库文件，开始安装..."
	cp -af "$SCRIPT_DIR/root/"* /
else
	echo "[INFO] 正在从 GitHub / jsDelivr 下载 LiteProxy 文件..."
	fetch_file() {
		rel="$1"
		dst="$2"
		if ! curl -sSLf --connect-timeout 8 --max-time 25 -o "${dst}.tmp" "${RAW_BASE}/${rel}" 2>/dev/null; then
			curl -sSLf --connect-timeout 8 --max-time 25 -o "${dst}.tmp" "${FALLBACK_BASE}/${rel}"
		fi
		mv "${dst}.tmp" "$dst"
		echo "  -> $dst"
	}

	fetch_file "root/etc/init.d/liteproxy" "/etc/init.d/liteproxy"
	fetch_file "root/usr/libexec/liteproxy/core.uc" "/usr/libexec/liteproxy/core.uc"
	fetch_file "root/usr/libexec/liteproxy/tproxy.sh" "/usr/libexec/liteproxy/tproxy.sh"
	fetch_file "root/usr/share/rpcd/ucode/luci.liteproxy" "/usr/share/rpcd/ucode/luci.liteproxy"
	fetch_file "root/usr/share/luci/menu.d/luci-app-liteproxy.json" "/usr/share/luci/menu.d/luci-app-liteproxy.json"
	fetch_file "root/usr/share/rpcd/acl.d/luci-app-liteproxy.json" "/usr/share/rpcd/acl.d/luci-app-liteproxy.json"
	fetch_file "root/www/luci-static/resources/view/liteproxy.js" "/www/luci-static/resources/view/liteproxy.js"
fi

chmod 755 /etc/init.d/liteproxy /usr/libexec/liteproxy/tproxy.sh

echo "[INFO] 清理 LuCI 缓存并重启 rpcd..."
rm -rf /tmp/luci-indexcache* /tmp/luci-modulecache/*
/etc/init.d/rpcd restart
sleep 1

if ubus list luci.liteproxy >/dev/null 2>&1; then
	echo "[OK] LiteProxy 安装成功！"
	echo "     请刷新路由器 LuCI 后台，进入「服务 -> LiteProxy」开始使用。"
else
	echo "[WARN] rpcd 尚未注册 luci.liteproxy，请运行 ucode -c /usr/share/rpcd/ucode/luci.liteproxy 检查。"
fi
