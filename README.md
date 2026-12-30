# LiteProxy for OpenWrt

一款专为小内存 OpenWrt（24.10 / 25.12+, `nftables` / `fw4`）打造的**极致轻量级代理插件** —— 结合 **v2rayN 式直接复制粘贴节点** 与 **Shadowrocket（小火箭）式可视化分流体验**，彻底告别手写 YAML 与动辄 150–250 MB 内存占用的重型插件。

## 核心特点

- **极致省内存（常驻约 25–40 MB）**
  - 单进程 `mihomo` 内核，通过 `procd` 注入 `GOMEMLIMIT` + `GOGC=20` 软封顶，开启 `memconservative` 与 `succinct` 匹配器；
  - 抛弃 20–30 MB 巨型 `GeoSite.dat` / `GeoIP.dat`，全面采用按需 `.mrs` 二进制规则集（全套规则缓存仅约 **640 KB**）；
  - 管理界面直接复用 OpenWrt 原生 `rpcd` + `ucode`，**关闭网页时后端占 0 KB 内存**，不额外常驻进程、不新开端口、自动复用 LuCI 登录鉴权。
- **v2rayN 式粘贴即用，零 YAML 操作**
  - 直接粘贴单条、多条或 Base64 节点链接导入，支持：
    - **`VLESS`**（完整支持 `xhttp` / `splithttp` + `Reality`、`xtls-rprx-vision` + `Reality`、`WS`、`gRPC`、`HTTPUpgrade`、`TLS`）
    - **`VMess`**、**`Trojan`**、**`Shadowsocks (SS)`**、**`Hysteria2 (hy2://)`**、**`TUIC`**、**`AnyTLS`**、**`SOCKS5`**
  - 支持 Base64 / 文本订阅链接添加与一键更新；
  - **节点折叠分组**：支持导入指定分组、单节点移动、分组重命名/合并、一键全部展开/折叠、一键全节点测速、点击即热切换节点。
- **Shadowrocket（小火箭）式规则与 DNS 自由控制**
  - **模式三段秒切**：`规则分流 (配置)` / `全局代理` / `全局直连`（通过内核 API 热切换，无需重启）；
  - **自由指定特定节点**：每个规则集、自定义规则、甚至默认兜底分流（`FINAL / MATCH`）均支持选择 `PROXY` / `DIRECT` / `REJECT` 或**直接指定某台特定节点**；
  - **GitHub 规则直链一键导入**：直接粘贴 `github.com/.../blob/...` 或 `raw` 链接（`.mrs` / `.list` / `.yaml` / 小火箭 `.conf`），自动通过国内加速镜像拉取并识别格式；内置 MetaCubeX / blackmatrix7 / ACL4SSR 热门规则快捷库与广告拦截预设；
  - **自由 DNS 配置**：独立配置国内直连 DNS、国外代理 DoH/DoT、`Fake-IP` / `Redir-Host` 切换、跳过域名、IPv6（AAAA）开关与局域网 53 端口劫持（关闭代理秒还原，不改系统 `dnsmasq`）。
- **纯 `nftables` 独立隔离，兼容硬件加速**
  - 使用独立 `table inet liteproxy` 处理 TProxy（TCP + UDP）与 DNS 劫持，不修改 `/etc/config/firewall` 和 `fw4`，兼容 MediaTek Filogic（如 MT7981 / Cudy TR3000）等硬件卸载；关闭即彻底清理所有规则；
  - 自动适配 Argon 深色/浅色主题与手机浏览器响应式布局；
  - **内置一键更新**：支持在网页端自动识别 CPU 架构检查并安全更新 `mihomo` 内核（下载后先校验配置通过才替换，失败保留旧内核）以及一键拉取最新 LiteProxy 插件代码。

## 系统要求

- OpenWrt 23.05 / 24.10 / 25.12+（使用 `fw4` / `nftables` 与 `ucode`）
- 必需依赖：`ucode`、`curl`、`kmod-nft-tproxy`、`kmod-nft-socket`、`kmod-nft-nat`
- 内核文件：`mihomo`（Meta）二进制文件放于 `/usr/bin/mihomo-lite`（安装脚本会自动探测并复用系统里已有的 `/usr/bin/mihomo` 或 `/etc/openclash/core/clash_meta`）

## 一键安装

在路由器 SSH 终端执行：

```sh
curl -sSL https://testingcf.jsdelivr.net/gh/LowBiu/openwrt-liteproxy@main/install.sh | sh
```

或使用 GitHub Raw：

```sh
curl -sSL https://raw.githubusercontent.com/LowBiu/openwrt-liteproxy/main/install.sh | sh
```

安装完成后，刷新路由器 LuCI 后台（建议 `Ctrl/Cmd + Shift + R` 强制刷新），在左侧菜单进入 **服务 → LiteProxy** 即可使用。

## 卸载

保留配置文件卸载：

```sh
curl -sSL https://testingcf.jsdelivr.net/gh/LowBiu/openwrt-liteproxy@main/uninstall.sh | sh
```

彻底清除插件、配置与规则缓存：

```sh
curl -sSL https://testingcf.jsdelivr.net/gh/LowBiu/openwrt-liteproxy@main/uninstall.sh | sh -s -- --purge
```

## 目录结构

```text
├── install.sh                                       # 一键安装脚本
├── uninstall.sh                                     # 一键卸载脚本
└── root/
    ├── etc/init.d/liteproxy                         # procd 守护脚本（GOMEMLIMIT + GOGC 内存控制）
    ├── usr/libexec/liteproxy/
    │   ├── core.uc                                  # URI 解析器、规则解析、mihomo JSON 生成器
    │   └── tproxy.sh                                # 独立 nftables TProxy 与 DNS 劫持脚本
    ├── usr/share/luci/menu.d/luci-app-liteproxy.json
    ├── usr/share/rpcd/acl.d/luci-app-liteproxy.json
    ├── usr/share/rpcd/ucode/luci.liteproxy          # 原生 rpcd ubus API（0 KB 常驻）
    └── www/luci-static/resources/view/liteproxy.js  # 小火箭 + v2rayN 风格 LuCI 前端
```

## License

MIT
