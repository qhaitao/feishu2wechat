# Feishu to WeChat Publisher

飞书文档一键发布微信公众号的 Tampermonkey 用户脚本。

## 项目结构

```
feishu2wechat/
├── feishu2wechat.user.js   # 主脚本文件（Tampermonkey 用户脚本）
├── README.md               # 项目说明文档
├── LICENSE                 # MIT 开源协议
├── .gitignore              # Git 忽略规则
├── CLAUDE.md               # 架构文档（本文件）
├── PRD.md                  # 产品需求文档
└── DOM_RESEARCH.md         # 飞书 DOM 结构研究笔记
```

## 核心模块

### feishu2wechat.user.js

主脚本分为以下模块：

| 模块 | 职责 |
|------|------|
| `Config` | 配置管理 — AppID/AppSecret 的读写 |
| `UI` | 用户界面 — Toast、Modal、按钮注入 |
| `FeishuParser` | 飞书解析 — DOM 遍历、内容提取、样式转换 |
| `StyleEngine` | 样式引擎 — 生成微信兼容的 HTML |
| `WechatAPI` | 微信 API — Token、图片上传、草稿创建 |
| `App` | 应用入口 — 初始化、发布流程 |

### 关键技术决策

1. **边滚动边收集** — 飞书使用虚拟化渲染，滚动时动态加载/卸载 DOM。必须在滚动过程中实时收集块数据。

2. **computedStyle 提取样式** — 飞书通过 CSS 类名和 CSS 变量应用颜色（如 `textHighlight-ccmtoken-doc-textcolor-red`）。使用 `getComputedStyle()` 获取实际渲染的 RGB 值。

3. **顶层块过滤** — 飞书 Wiki 的所有内容都嵌套在 `data-block-type="page"` 下。需要将 `page` 视为透明容器，只过滤 `callout/quote/grid` 等容器的子块。

4. **封面图处理** — 微信草稿 API 必须有 `thumb_media_id`。使用第一张图片的 `media_id` 作为封面，没有图片时不传该字段。

## 开发注意事项

- 使用 `GM_xmlhttpRequest` 跨域请求微信 API
- 使用 `GM_setValue/getValue` 本地存储配置
- 按钮使用 `position: fixed` 避免被飞书 SPA 路由删除
- 图片上传使用 FormData + fetch（不能用 GM_xmlhttpRequest 的 data 字段）

## 版本历史

- v2.0.1 — 修复 invalid media_id 错误，优化封面图处理
- v2.0.0 — 重构解析器，边滚动边收集，computedStyle 颜色提取
- v1.0.0 — 初始版本
