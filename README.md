# zzz-sunbringer-newapi-theme

> 《绝区零（Zenless Zone Zero）》**挽昼 · Sunbringer** 多壁纸可切换主题与独立满屏首页，面向 **New API `v1.0.0+`**（`React + Rsbuild + Tailwind CSS 4 + shadcn/ui`），通过 Nginx `sub_filter` 零侵入外挂，**无需修改或重新构建官方 Docker 镜像**。

## 特性亮点

- **零镜像改动 & 首帧防闪烁**：通过 Nginx 仅在 `location /` 的 `text/html` 响应中注入同步内联脚本，首绘前写入 `data-zzz-skin` / `data-zzz-scrim` / `data-zzz-blur`，避免刷新先闪白或默认蓝色；推理接口 `/(v1|v1beta|...)/` 完全绕过 `sub_filter`，保持零缓冲与 `no-store`。
- **6 套挽昼原生 4K（`3840×2160`）官方壁纸 + `native` 一键兜底**：
  - 默认皮肤 **`sunbringer-dusk`（暮色百叶）** 延续 [zzz-sunbringer-nezha-theme](https://github.com/yifulin114514143/zzz-sunbringer-nezha-theme) 的深青石板蓝磨砂玻璃与冰青高光（`#5ec8e5` / 浅色 `#0891b2`）。
  - 右下角默认折叠的「外观」胶囊支持实时切换 6 套挽昼 4K 皮肤 / `native` 原生样式，以及**遮罩（通透 / 标准 / 专注）**、**磨砂（轻盈 / 标准 / 柔和）**三档调节；预览缩略图仅在展开面板时懒加载（6 张合计 `26.7 KB`）。
  - 保留 `html[data-zzz-skin="..."]` 扩展架构，方便后续继续追加其他角色。
- **独立满屏首页（`custom/home.html`）**：
  - 嵌入 New API 沙箱 `iframe`（不含 `allow-same-origin`）时，背景保持透明无缝复用父层同一张 4K 壁纸（零重复解码、零接缝错位），并通过 `postMessage` 双向桥接外观状态、亮/暗模式、实时 `/api/status`、顶层路由跳转（兼容 `v1.x` 的 `/sign-in`、`/keys/`、`/playground/`、`/pricing`、`/dashboard/`）与剪贴板一键复制。
  - 在 `sunbringer-starlight` 与 `sunbringer-amber`（人物居右）两套皮肤下，桌面端自动切换为左对齐单列布局，让右半屏人物完整露脸。
  - 内置 `Cherry Studio` / `ChatBox` / `Claude Code` 配置切换、一键复制接口地址及流式输出/省流提醒。
- **可读性优先的控制台覆写**：非首页自动适度加深背景遮罩保障表格、日志与表单清晰；弹窗、下拉菜单、Select、Popover 等浮层维持 `0.94–0.95` 高不透明度；卡片内嵌表格取消二次 `backdrop-filter` 避免掉帧。
- **适配 `v1.x` 的静态缓存优化**：将 Nginx 强缓存范围从旧版 `/assets/` 扩展至 `^/(static|assets)/`（`7d immutable`），壁纸目录 `/custom/bg/` 缓存 30 天。

## 收录壁纸清单（全原生 4K `3840×2160` WebP）

| Preset Slug | 中文名 | 官方来源 | 实测分辨率 | WebP 体积 | 焦点位置 | 暗 / 浅强调色 |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| `sunbringer-dusk`（默认） | 暮色百叶 | 官方夕阳百叶窗 4K 原画（同 `zzz-sunbringer-nezha-theme`） | `3840×2160` | `281 KB` | `50% 28%` | `#5ec8e5` / `#0891b2` |
| `sunbringer-starlight` | 星芒静坐 | HoYoLAB 官方帖 `47746749`（`#10`） | `3840×2160` | `151 KB` | `66% 28%` | `#ecc865` / `#2563eb` |
| `sunbringer-spear` | 苍穹长枪 | HoYoLAB 官方帖 `47746749`（`#05`） | `3840×2160` | `236 KB` | `58% 52%` | `#82b8ea` / `#2b5b94` |
| `sunbringer-matrix` | 次元立方 | HoYoLAB 官方帖 `47746749`（`#06`） | `3840×2160` | `331 KB` | `50% 54%` | `#63acff` / `#3b5bdb` |
| `sunbringer-amber` | 琥珀余晖 | HoYoLAB 官方帖 `47746749`（`#08`） | `3840×2160` | `132 KB` | `64% 26%` | `#f0b066` / `#b45f1a` |
| `sunbringer-azure` | 苍焰双影 | HoYoLAB 官方帖 `47746749`（`#09`） | `3840×2160` | `223 KB` | `50% 28%` | `#38d3f7` / `#0284c7` |

## 目录结构

```text
.
├── custom/
│   ├── bg/
│   │   ├── sunbringer-*.webp         # 6 张 3840×2160 官方 4K 壁纸（总计 1.32 MB）
│   │   └── thumb-sunbringer-*.webp   # 6 张 240×135 懒加载预览图（总计 26.7 KB）
│   ├── zzz-skin.css                  # 语义变量覆写、预设色盘、磨砂玻璃与胶囊样式
│   ├── zzz-switcher.js               # 外观切换器与 sandbox iframe postMessage 双向桥
│   └── home.html                     # 独立满屏首页（兼容嵌入与独立直开）
├── deploy/
│   ├── nginx-snippet.conf.example    # 脱敏版 Nginx 缓存与 sub_filter 注入模板
│   └── home-page-backup.md           # 原首页 Markdown 文案备份
├── deploy.sh                         # 一键幂等发布脚本
├── LICENSE
└── README.md
```

## 快速部署

1. 将 `custom/` 上传至服务器（如 `/opt/new-api/custom/`）：
   ```bash
   REMOTE_HOST="ubuntu@your-server" SSH_KEY="$HOME/.ssh/your_key" ./deploy.sh
   ```
2. 备份现有 Nginx 站点配置后，参考 [deploy/nginx-snippet.conf.example](deploy/nginx-snippet.conf.example) 添加 `/custom/bg/`、`/custom/`、`^/(static|assets)/` 与 `location /` 的 `sub_filter` 配置，执行 `sudo nginx -t && sudo systemctl reload nginx`。
3. 在 New API 后台 **系统设置 → 运营/个性化设置 → 首页内容（`HomePageContent`）** 中填入完整 URL：
   ```text
   https://YOUR_DOMAIN/custom/home.html
   ```

## 扩展新角色皮肤

1. 将 ≥ 2K 横屏 WebP 放入 `custom/bg/<role-slug>.webp`，并生成 `240×135` 缩略图 `custom/bg/thumb-<role-slug>.webp`。
2. 在 `custom/zzz-skin.css` 与 `custom/home.html` 中新增 `html[data-zzz-skin="<role-slug>"]` 与 `html.dark[data-zzz-skin="<role-slug>"]` 色盘块。
3. 在 `custom/zzz-switcher.js` 的 `SKINS` 数组与 Nginx 防闪烁内联脚本的白名单数组 `v` 中追加该 slug，并递增 `?v=...` 版本参数后运行 `./deploy.sh`。

## 回滚方法

1. 恢复备份的 Nginx 配置并重载：`sudo cp /etc/nginx/newapi-local.bak-skin /etc/nginx/sites-available/newapi-local && sudo nginx -t && sudo systemctl reload nginx`。
2. 将 New API 后台 `HomePageContent` 恢复为 [deploy/home-page-backup.md](deploy/home-page-backup.md) 的内容。

## 版权声明

- **代码许可**：本仓库原创 CSS / JS / HTML、脚本与配置模板基于 [MIT License](LICENSE) 开源。
- **美术素材声明**：角色「挽昼 / Sunbringer」及《绝区零（Zenless Zone Zero）》相关官方壁纸素材版权归 **HoYoverse / miHoYo（米哈游）** 所有（`©miHoYo ALL RIGHTS RESERVED`）。本仓库仅作**非商业、无盈利的个人粉丝二创主题展示**；如有版权方异议请提 Issue，将第一时间移除相关图片。
