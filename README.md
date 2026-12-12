# zzz-sunbringer-newapi-theme

> 《绝区零（Zenless Zone Zero）》**挽昼 · Sunbringer** 多壁纸可切换主题与独立满屏首页，面向 **New API `v1.0.0+`**（`React + Rsbuild + Tailwind CSS 4 + shadcn/ui`），通过 Nginx `sub_filter` 零侵入外挂，**无需修改或重新构建官方 Docker 镜像**。

## 特性亮点

- **零镜像改动 & 首帧防闪烁**：通过 Nginx 仅在 `location /` 的 `text/html` 响应中注入同步内联脚本，首绘前写入 `data-zzz-skin` / `data-zzz-scrim` / `data-zzz-blur`，避免刷新先闪白或默认蓝色；推理接口 `/(v1|v1beta|...)/` 完全绕过 `sub_filter`，保持零缓冲与 `no-store`。
- **6 套挽昼原生 4K（`3840×2160`）官方壁纸 + 悬停预加载 + 纯享壁纸模式 + `native` 一键兜底**：
  - 默认皮肤 **`sunbringer-dusk`（暮色百叶）** 延续 [zzz-sunbringer-nezha-theme](https://github.com/yifulin114514143/zzz-sunbringer-nezha-theme) 的 `165deg` 斜向磨砂玻璃光泽、悬浮主题色边光与冰青高光（`#5ec8e5` / 浅色 `#0891b2`）。
  - 右边缘极简贴边「外观」小耳标（`z-index: 42`，打开任意抽屉/弹窗自动隐身零遮挡）支持实时切换 6 套挽昼 4K 皮肤 / `native` 原生样式，以及**遮罩（通透 / 标准 / 专注）**、**磨砂（轻盈 / 标准 / 柔和）**三档调节；缩略图按需懒加载，悬停即静默预加载对应 4K `.webp` 实现无闪烁秒切；面板底栏内置「纯享壁纸」一键隐匿前景 UI 全屏赏图（按 `Esc` 或点底部胶囊恢复）。
  - 保留 `html[data-zzz-skin="..."]` 扩展架构，方便后续继续追加其他角色。
- **三页一体定制化（`home.html` / `about.html` / `docs.html`）**：
  - `custom/home.html`（独立满屏首页）与 `custom/about.html`（关于中转站）嵌入 New API 沙箱 `iframe` 时透明复用父层 4K 壁纸并经 `postMessage` 实时同步皮肤、亮暗 `color-scheme`、纯享模式、`/api/status` 与剪贴板复制；`sunbringer-starlight` / `sunbringer-amber` 下首页桌面端自动左对齐给右侧人物留白。
  - `custom/docs.html`（独立中文接入文档）共享本地外观与明暗设置，内置 `Cherry Studio` / `Cursor` / `ChatBox` / `Claude Code` / `沉浸式翻译` / `Python & curl` 配置速查与一键复制。
- **全站页面精细化覆写（v3）**：
  - API 密钥页（`/keys`）新增与 React `#root` 物理隔离的顶部**快捷 API 端点复制条**（自动读取 `/api/status` 的 `api_info`，悬停显示客户端提示、点击一键复制、滚动与打开抽屉时自动隐身零遮挡）；
  - 全站多分组语义色胶囊与下拉美化（`default`/`deepseek`/`glm`/`kimi`/`minimax`/`hunyuan`/`lite`/`routing`/`vip` 各自匹配柔和主题色与发光小圆点，纯 `data-*` 属性标注不侵入 React DOM）；
  - 模型广场（`/pricing`）精修斜向玻璃卡片、降噪压淡 `0` 计数筛选与无实时数据占位行、防底栏数值重叠；排行榜（`/rankings`）升级悬浮磨砂分段胶囊、单列稀疏收敛与柔化图表；认证页（`/sign-in` / `/sign-up`）补对角 L 型角标与 Turnstile `65px` 居中防抖占位；控制台（`/keys` / `/dashboard`）统一低密度表格与卡片呼吸感；侧边栏当前项加 `2.5px` 发光竖条、全站启用 `tabular-nums` 等宽数字与主题色滚动条。
- **适配 `v1.x` 的静态缓存优化**：`^/(static|assets)/` 强缓存 `7d immutable`，`/custom/bg/` 缓存 30 天，`/custom/*.html` 精准短缓存 `5m` 方便随时更新文案。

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
│   ├── zzz-skin.css                  # 语义变量覆写、斜向玻璃卡片、广场/榜单/认证页精修
│   ├── zzz-switcher.js               # 外观切换器、4K 悬停预加载、纯享模式与双 iframe 桥
│   ├── home.html                     # 独立满屏首页（兼容嵌入与独立直开）
│   ├── about.html                    # 定制关于页（兼容嵌入与独立直开）
│   └── docs.html                     # 定制专属接入文档（共享 6 套皮肤与明暗模式）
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
3. 在 New API 后台 **系统设置 → 运营/个性化设置** 中分别填入：
   - 首页内容（`HomePageContent`）：`https://YOUR_DOMAIN/custom/home.html`
   - 关于内容（`About`）：`https://YOUR_DOMAIN/custom/about.html`
   - 文档地址（`general_setting.docs_link`）：`https://YOUR_DOMAIN/custom/docs.html`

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
