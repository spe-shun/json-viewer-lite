# JSON Viewer Lite

JSON Viewer Lite 是一款用于调试 API 和查看本地 JSON 文件的 Chrome 扩展。直接打开接口地址，响应会自动排成可折叠的树。手头只有一段文本或一个文件时，点击扩展图标即可打开独立工作台。

**所有 JSON 都在浏览器内处理。** 扩展不会上传数据或保存输入历史，关闭工作台前请下载需要保留的结果。

[**下载最新版 Chrome 扩展 ZIP**](https://github.com/spe-shun/json-viewer-lite/releases/latest/download/json-viewer-lite.zip) · [安装与更新](#安装与更新) · [工作台预览](#工作台预览) · [使用](#使用) · [实现与边界](#实现与边界)

## 适用场景

| 你想做什么 | 如何操作 |
| --- | --- |
| 调试接口，定位嵌套字段 | 按键名或值搜索，自动展开命中的父节点，再复制路径或节点内容。 |
| 查看大型 JSON 文件 | 在工作台导入文件。树形视图只渲染可见区域附近的行，搜索可跨页定位。 |
| 整理请求体或配置文件 | 粘贴文本后格式化、检查语法，按需复制压缩版或下载完整文档。 |
| 核对原始数据 | 切换原文与格式化视图。排版会保留大整数、重复键、转义和 `1.00` 这样的数字写法。 |

## 安装与更新

扩展使用 Chrome Manifest V3，无须安装 npm 依赖或构建。

1. [**下载最新版 Chrome 扩展 ZIP**](https://github.com/spe-shun/json-viewer-lite/releases/latest/download/json-viewer-lite.zip)，将 `json-viewer-lite.zip` 解压到长期保留的目录。
2. 在 Chrome 地址栏打开 `chrome://extensions/`，启用「开发者模式」。如果已安装其他 JSON 查看器，建议先停用，避免重复处理同一响应。
3. 点击「加载已解压的扩展程序」，选择解压后直接包含 `manifest.json` 的文件夹。
4. 从 Chrome 扩展菜单打开 JSON Viewer Lite，点击「试用示例」。搜索 `小陈`，选中结果后点击「复制路径」，应得到 `$.users[1].name`。

Chrome 会持续从该目录加载扩展，请保留它。更新时先保存工作台内容，将新版扩展包解压到原目录，然后到扩展管理页重新加载，刷新已打开的接口页。

如果从 Git 仓库安装，请在第 3 步选择仓库中的 [extension/](extension/) 目录。

## 工作台预览

### 浅色模式

![浅色工作台，左侧输入 JSON，右侧高亮搜索结果并显示选中节点的路径](docs/screenshots/light.png)

### 深色模式

![深色工作台，展开嵌套数组并搜索 name 字段](docs/screenshots/dark.png)

## 使用

左右拖动分隔线调整输入区宽度，双击恢复，键盘聚焦后可用方向键微调。窄窗口自动上下排列。右上角的明暗按钮可临时切换当前页主题，默认跟随系统。

- 点击 Chrome 工具栏的扩展图标打开独立工作台。也可在自动查看页面点「打开工作台」，打开空白标签页，不会自动传入接口数据。
- 在左侧粘贴 JSON，点「格式化」或按 ⌘ / Ctrl + Enter。右侧显示结果，左侧保留输入。「压缩」会改写输入，「复制压缩版」只复制。修改输入后需重新格式化。导入文件和点击「示例」会替换当前输入。
- 点三角折叠或展开，选中行后可复制 JSON 路径或节点值。路径从 $ 开始，数组下标从 0 开始。重复键会显示相同路径，复制节点以选中的行为准。
- 在结果区按 ⌘ / Ctrl + F，或直接点击搜索框。支持按键、值、全部及区分大小写搜索。Enter / Shift + Enter 前后切换，Esc 清空。按含匹配项的行计数，在原始词法文本中查找，每行标出首个匹配。自动跨页定位并展开祖先。
- 「复制」和「下载」输出当前视图的完整文档，包含折叠和分页隐藏的内容。「查看原文」可切换到原始文本。

## 实现与边界

**为什么需要访问所有 HTTP 和 HTTPS 网站？** 接口可能位于任意域名，扩展需要在页面加载后检查响应类型。普通 HTML 页面会在类型检查后直接退出。若在 Chrome 中限制站点访问权限，未授权的站点无法自动排版，仍可使用独立工作台。

- 仅处理 HTTP / HTTPS 顶层 JSON、+json 和包含对象或数组的纯文本。HTML 不遍历、不克隆、不发请求。无效接口响应保持浏览器原样。非安全 HTTP 页面可能不支持剪贴板。
- 使用 JSON.parse 校验严格 JSON，使用 [Microsoft node-jsonc-parser](https://github.com/microsoft/node-jsonc-parser) 3.3.1 的扫描器保留数字字面量、重复键和转义。extension/vendor/scanner.js 来自 npm 的 lib/esm/impl/scanner.js，仅将 ES 模块导出改为经典脚本包装。[MIT 许可](extension/vendor/LICENSE.txt)。
- 视图按可见行渲染，每 2 万个可见逻辑行分页，缩进最多 128 层。索引构建分段让出主线程。完整输入、索引和输出仍需内存，解析、搜索和导出可能暂时阻塞，超长单行字符串也影响性能。没有无限大小保证。
- 后台脚本仅用于打开工作台。浏览器自带的 JSON 视图可能在扩展运行前先处理响应。

## 验证

安装 Python Playwright 和 Chromium 后运行 `python smoke.py`，可通过 CHROMIUM 指定可执行文件。默认生成 125000 条记录，`JSON_ROWS=500000 python smoke.py` 可测更大样本。测试使用本地 HTTP 页面，在 Chromium 注入同一组脚本模拟接口和面板，检查格式化、无效输入、搜索、路径、剪贴板、导出及普通页面图片请求。真实 Chrome 中另测安装、自动注入、扩展图标和工作台入口。

## 许可证

项目采用 [MIT 许可证](LICENSE)。随扩展分发的 Microsoft JSON 扫描器保留了[上游版权和许可声明](extension/vendor/LICENSE.txt)。
