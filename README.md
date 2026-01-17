# Feishu to WeChat Publisher

[![GitHub license](https://img.shields.io/github/license/your-username/feishu2wechat)](LICENSE)
[![Tampermonkey](https://img.shields.io/badge/Tampermonkey-Compatible-green)](https://www.tampermonkey.net/)

**一键将飞书文档发布到微信公众号** — 无需复制粘贴，无需格式调整，3分钟搞定原来要半小时的活。

## ✨ 功能特点

- 📝 **一键发布** — 点击按钮自动解析飞书文档并发布到微信公众号草稿箱
- 🎨 **保留格式** — 标题、列表、代码块、表格、高亮块等格式完美保留
- 🖼️ **自动处理图片** — 自动上传图片到微信服务器并替换链接
- 📋 **复制 HTML** — 未认证公众号可复制 HTML 手动粘贴
- 🔒 **本地存储** — AppID 和 AppSecret 存储在本地，安全可靠

## 📦 安装

### 前置要求
- 浏览器安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)

### 安装步骤

1. 点击 [此处安装脚本](https://raw.githubusercontent.com/your-username/feishu2wechat/main/feishu2wechat.user.js)
2. Tampermonkey 会自动弹出安装确认页面，点击"安装"
3. 打开任意飞书文档页面，右上角会出现"📤 发布到微信"按钮

## ⚙️ 配置

首次使用需要配置微信公众号 AppID 和 AppSecret：

1. 登录 [微信公众平台](https://mp.weixin.qq.com/)
2. 进入 **设置与开发 → 基本配置**
3. 找到 AppID 和 AppSecret（需要管理员扫码查看）
4. 将 IP 地址加入白名单（查看 [如何获取 IP](https://tool.lu/ip/)）
5. 点击脚本按钮，首次使用会弹出配置窗口，填入 AppID 和 AppSecret

## 🚀 使用方法

1. 打开飞书文档（支持 docx、wiki、docs 格式）
2. 点击右上角的 **📤 发布到微信** 按钮
3. 在预览窗口检查内容，修改标题和摘要（可选）
4. 点击 **📤 发布草稿** 发布到公众号草稿箱
5. 或点击 **📋 复制 HTML** 手动粘贴到公众号后台

## 📝 支持的内容类型

| 类型 | 支持情况 |
|------|----------|
| 文本段落 | ✅ |
| 标题 (H1-H6) | ✅ |
| 有序/无序列表 | ✅ |
| 代码块 | ✅ |
| 引用块 | ✅ |
| 高亮块 (Callout) | ✅ 含背景色 |
| 图片 | ✅ 自动上传 |
| 表格 | ✅ |
| 分割线 | ✅ |
| 文件附件 | ⚠️ 显示为文件名 |
| 加粗/斜体/删除线 | ✅ |
| 彩色文字 | ✅ |
| 链接 | ✅ |

## 🔧 常见问题

### Q: 发布失败提示 "invalid media_id"
A: 这通常是因为文档没有图片。微信草稿需要封面图，请在文档中添加至少一张图片，或使用"复制 HTML"功能手动发布。

### Q: 发布失败提示 "invalid IP"
A: 需要在微信公众平台将你的 IP 地址加入白名单。访问 https://tool.lu/ip/ 获取当前 IP。

### Q: 内容显示不完整
A: 飞书使用懒加载，请在发布前先手动滚动浏览整个文档，确保所有内容加载完成。

### Q: 未认证公众号怎么使用？
A: 未认证公众号无法使用 API 发布，请使用"复制 HTML"功能，然后粘贴到公众号后台的图文编辑器中。

## 📄 License

[MIT License](LICENSE)

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## ⚠️ 免责声明

本工具仅供学习交流使用，请遵守微信公众平台使用规范。因使用本工具产生的任何问题，作者不承担责任。
