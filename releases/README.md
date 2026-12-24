# Windows 预编译包

当前版本：**1.11.0**

- 安装包（推荐，支持应用内自动更新）：见 [GitHub Releases](https://github.com/worrysprite/WoWAddonManager/releases/latest) 中的 `*-setup.exe`
- 便携版：同页的 `WoW-Addon-Manager.exe`（需手动下载替换）

首次运行若被 SmartScreen 拦截，选择“仍要运行”。需已安装 WebView2（Win10/11 通常自带）。

## 自动更新

- **安装包**：启动后会静默检查 GitHub Releases；有新版本时后台下载，提示「重启以安装」。
- **便携版**：仅提示新版本并打开 [Releases](https://github.com/worrysprite/WoWAddonManager/releases/latest) 下载页。
- 发版：推送 `v*` 标签触发 `.github/workflows/release.yml`，生成 NSIS 安装包、签名、`latest.json` 与便携 exe。
- 仓库 Secrets 需配置 `TAURI_SIGNING_PRIVATE_KEY`（可选 `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`）。

下载（最新）：https://github.com/worrysprite/WoWAddonManager/releases/latest

## 1.11.0 更新
- 详情弹窗顶栏固定图标、插件名与关闭按钮，仅下方内容滚动。浏览列表详情在关闭按钮左侧提供游戏版本下拉与安装（版本与列表项相同：不显示不支持或未安装的客户端）；已安装列表详情不显示下拉，安装改为删除

## 1.10.0 更新
- 改进：接入 Tauri 单实例；二次启动不再新建进程，而是还原并聚焦已有主窗口（含最小化 / 隐藏场景）

## 1.9.2 更新
- 修复：Forever DBM 合集优先 TOC `X-Curse-Project-ID` 为父项（含 CF 全目录盖章场景），扫描折叠优选 TOC anchor / 有 Author 的 id 目录；富化与兄弟 TOC 回填缺失作者；手动多目录安装时若 TOC 项目 id 唯一则盖到全部 accepted 文件夹。不按文件夹品牌前缀猜合集
- 修复：从备份恢复 Interface 后已安装列表图标丢失。现会重新读取 `wow-addon-manager.json` 中的 CF 缩略图；失效的本地图标路径会经图标缓存/`cf-{id}` 修复或清空后由后台富化重新拉取；新安装写入清单的缩略图改为可移植的 CDN 地址

## 1.9.1 更新
- 修复：Forever（无限）上手动安装最新 `DBM-Vanilla_SoD` 后仍显示 Update；安装成功提示与列表误用子 TOC 标题。现只取合集父项，toast/列表用 CurseForge 包名「DBM - Forever and Vanilla」（`related_folders == [self]` 时也会改写），并写回 manifest；文案由「已手动安装」改为「已安装」
- 修复：手动安装（如 Forever Auctionator）按 CF `latestFilesIndexes` 匹配客户端 `gameVersionTypeId` 且 `releaseType == 1`（跳过 Alpha），再以该 `fileId` 的 `fileName` / `fileDate` 判断：压缩包名相同则视为最新并 pin `file_id`；否则仅当 CF `fileDate` 晚于本地安装时间才显示 Update。不因 `allowModDistribution: false` 永久隐藏 Update

## 1.9.0 更新
- 改进：插件页「备份 / 恢复」仅同步 `Interface`；配置管理页新增「{版本} 角色列表」标题与「备份 / 恢复」，仅同步 `WTF`；设置中的备份路径仍为两者的父目录
- 修复：手动安装 `DBM-Vanilla_SoD` 合集后，已安装列表误以子插件「World Bosses / DBM-Azeroth」为父项；无限客户端上点更新提示找不到「DBM-Azeroth」包。现优先以带 `X-Curse-Project-ID` 的文件夹（如 `DBM-Raids-Vanilla`）为合集父项，更新时读取兄弟 TOC 的项目 ID，并显示 CurseForge 包名「DBM - Forever and Vanilla」
- 修复：设置中切换语言后，「语言已更新」提示改为目标语言显示
- 改进：设置页改为全宽双列布局（窄屏仍单列堆叠）

## 1.8.1 更新
- 改进：配置管理「复制配置」对话框改为勾选要复制的类别（默认勾选 SavedVariables）；可点空白处关闭；按钮顺序为「复制 / 取消」
- 改进：「已安装」页的标题、路径与操作按钮仅在「插件」页签内显示；插件路径显示至 `Interface`，配置管理页签显示 `WTF` 路径
- 修复：配置管理扫描账号时不再把 `WTF/Account/SavedVariables` 误列为账号
- 清理 Release 工作流警告：升级 `actions/checkout` / `actions/setup-node` 至 Node 24 运行时，并将 `tauri-apps/tauri-action` 升至 v1（修正被忽略的 `uploadUpdaterJson` 输入）

## 1.8.0 更新
- 手动安装支持一次多选压缩包，按顺序安装；按钮显示进度，失败项汇总到错误提示
- 各客户端「已安装」页增加「插件 / 配置管理」页签：可列出、删除、复制 WTF 账号与角色配置

## 1.7.3 更新
- 修复：无限客户端上已是最新的插件（如 QuestieDB）在浏览页仍显示「更新到无限」，已安装页仅有删除
- 改进：全部更新时多个插件因作者禁用 API 分发失败，对话框改为逐条追加列表（每项可打开 CurseForge），关闭后清空

## 1.7.2 更新
- 修复：浏览页安装成功后按钮仍显示「安装到{版本}」，未变为「{客户端版本名}已安装」
- 修复：从备份恢复后已安装列表仍显示恢复前内容，需手动扫描才更新

## 1.7.1 更新
- 修复：浏览页已安装按钮误显示 ISO 时间戳（如 `2026-11-19T…Z已安装`），改为与「安装到」相同的客户端版本名（如「经典旧世已安装」）
- 修复：作者禁用 API 分发、只能手动安装的插件，本地已是最新版本时「已安装」页仍显示「更新」按钮

## 1.7.0 更新
- 浏览页安装按钮：下载/解压进度与已安装更新一致；完成后显示「{version}已安装」；已安装但较旧时显示「更新到{version}」

## 1.6.3 更新
- 插件详情介绍中的链接改为在系统默认浏览器打开；全应用禁用右键菜单（搜索框等可编辑输入除外）

## 1.6.2 更新
- 浏览页分类/版本/翻页等重新查询时，使用搜索框当前内容（含清空后），不再沿用上次提交的关键词

## 1.6.1 更新
- 作者禁用 API 分发导致下载 403 时，弹出对话框说明原因，并提供「打开 CurseForge」按钮

## 1.6.0 更新
- 扫描插件：磁盘扫描结束后立即显示列表；CurseForge 更新检查与图标补全在后台进行
- 启动约 3 秒后检查一次已安装更新，之后每小时自动检查（有 API Key 时）
- 扫描进度「共 n 个」按套件折叠后的逻辑插件数计数
- 修复：官方 API 浏览/搜索正常但安装/更新下载返回 403（CDN 需 `x-api-key`，含 1.5.1）

## 1.5.1 更新
- 修复：官方 API 浏览/搜索正常但安装/更新下载返回 403（CDN `edge.forgecdn.net` 等自 2026-07-16 起也需要 `x-api-key`）

## 1.5.0 更新
- 扫描插件时显示实时发现进度（已找到{name}，共 n 个）
- 已安装页支持多插件并行更新，各自独立进度条
- 「全部更新」：最多 5 路并发排队，按钮显示剩余数量
- 修复扫描套件时子目录 TOC 无 Project-ID 导致的重复父行（Questie 等）

## 1.2.0 更新
- Forever（无限）：更新匹配优先 TOC `X-Curse-Project-ID`，无 ID 时按名称回退；无 Forever 文件时给出明确提示，不再写占位 TOC 误报「不兼容」
- 插件详情截图切换时显示加载转圈（已缓存图片不闪）
- 详情结果按插件缓存（最多 100）；默认窗口约屏幕 70%×80%；详情弹窗随窗口放大

## 1.1.0 更新
- 浏览页分类 API 过滤、搜索/扫描加载态、浮动 toast
- 安装按钮按客户端版本交集；应用内插件详情（截图 + 介绍）

## 1.0.0 更新
- 应用内自动更新（安装版静默下载，重启安装；便携版引导下载）
- 手工安装插件支持 CurseForge 同名在线更新与官方图标补全
- API 启用横幅与版权声明仅在浏览页显示；移除设置绿点与已安装列表 Manual/下载数
- 简体中文：筛选菜单与顶部客户端标签本地化

## 0.4.2 更新
- 日志从启动起始终按 INFO 记录（设置页仅查看）；级别可持久化
- CurseForge API 搜索补充诊断日志；空结果时自动重试；Key 粘贴杂质清理
- 备份/恢复弹窗不再显示「引擎：mirror」

## 0.4.1 更新
- 备份/恢复改为内置本地镜像同步，不再调用 Cygwin/系统 rsync（修复 Windows 盘符路径报错）
- 未变更文件跳过复制；浏览页移除演示数据回退

## 0.4.0 更新
- 备份 / 恢复不再闪出终端窗口（Windows 无控制台后台同步）
- 弹窗实时流式显示 rsync / 内置镜像同步进度
- 恢复成功后若列表扫描失败，不再掩盖已成功的恢复结果

## 0.3.0 更新
- 每个客户端可在设置「已检测到的客户端」中单独配置备份目录
- 手动安装合集先解压到暂存区，避免覆盖/删除已有同名插件
- Forever Camelot TOC / Interface 16001 合集兼容（已合入）

## 0.2.6 更新
- 客户端页支持备份 / 恢复 Interface 与 WTF（rsync 镜像同步；无 rsync 时用同等逻辑）
- 设置页可配备份路径；未设置时点击备份会跳转到该设置

## 0.2.5 更新
- 修复 Forever 插件（Interface 16001）被 Retail 12.x 版本号误拒（PrettyTooltip / ForeverForge 等）
- 已安装列表的更新/删除按钮移到卡片右侧

## 0.2.4 更新
- 修复 Questie 等多 TOC 插件误判不支持：按客户端选择 `*_Forever.toc` 等专用 TOC
- 浏览页增加 CurseForge 版权提示（可点开官网）
- 浏览页铺满窗口宽度；安装按钮仅显示插件支持的本地客户端

## 0.2.3 更新
- TOC 颜色码清理；不兼容客户端安装失败且不出现在列表
- 删除确认改用原生对话框，避免确认框弹出时列表空白
- 移除顶栏重复扫描；版本页可打开 Interface 目录
- 改语言不再误清空 API Key

## 0.2.2 更新
- 修复切换魔兽版本时插件列表串台 / 残留
- 设置页可查看、调整级别并保存运行日志（默认 WARN）
- 增加多语言（简体中文 / English），默认跟随系统语言
