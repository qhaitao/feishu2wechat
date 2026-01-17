# 飞书文档 DOM 结构调研报告

> **调研日期**: 2026-01-14  
> **调研方式**: 浏览器 DevTools + JavaScript 脚本分析

---

## 1. 测试页面

| 类型 | URL 模式 |
|------|---------|
| Wiki 文档 | `https://*.feishu.cn/wiki/*` |
| Docx 文档 | `https://*.feishu.cn/docx/*` |
| 帮助中心 | `https://www.feishu.cn/hc/zh-CN/articles/*` |

---

## 2. 核心选择器

### 2.1 主容器

```javascript
// Wiki 文档
const container = document.querySelector('.bear-web-x-container.docx-in-wiki');

// Docx 文档
const container = document.querySelector('.doc-content') 
                || document.querySelector('.editor-container');
```

### 2.2 文档标题

```javascript
// 标题通常在 data-block-type="page" 的块中
const title = document.querySelector('h1.page-block-content');

// 或者直接获取第一个 H1
const title = document.querySelector('h1');
```

### 2.3 内容块

**关键发现**: 飞书使用 `data-block-id` 和 `data-block-type` 属性标识内容块。

```javascript
// 获取所有内容块
const blocks = document.querySelectorAll('[data-block-id]');

// 获取块类型
const blockType = block.getAttribute('data-block-type');
```

---

## 3. Block 类型映射

| `data-block-type` | 对应内容 | HTML 转换目标 |
|-------------------|---------|--------------|
| `page` | 文档标题 | `<h1>` |
| `text` | 普通段落 | `<p>` |
| `h1` | 一级标题 | `<h1>` |
| `h2` | 二级标题 | `<h2>` |
| `h3` | 三级标题 | `<h3>` |
| `h4` | 四级标题 | `<h4>` |
| `h5` | 五级标题 | `<h5>` |
| `h6` | 六级标题 | `<h6>` |
| `bullet` | 无序列表项 | `<ul><li>` |
| `ordered` | 有序列表项 | `<ol><li>` |
| `image` | 图片 | `<img>` |
| `code` | 代码块 | `<pre><code>` |
| `quote` | 引用块 | `<blockquote>` |
| `callout` | 高亮提示块 | `<div class="callout">` |
| `divider` | 分割线 | `<hr>` |

---

## 4. 文本格式化

飞书使用**内联样式**而非语义标签：

```html
<!-- 飞书 DOM -->
<span style="font-weight:bold;">加粗文本</span>
<span style="font-style:italic;">斜体文本</span>
<span style="text-decoration:underline;">下划线文本</span>
<a class="docx-link" href="...">链接文本</a>
```

**转换策略**:
```javascript
// 需要解析 style 属性，转换为微信兼容格式
// font-weight:bold → <strong> 或保留内联样式
// font-style:italic → <em> 或保留内联样式
```

---

## 5. 图片处理

### 5.1 图片 URL 模式

```
https://p1-hera.feishucdn.com/tos-cn-i-jbbdkfciu3/...
https://s3-imfile.feishucdn.com/static-resource/v1/...
```

### 5.2 防盗链

飞书图片有防盗链保护，需要在请求头中设置 `Referer`:

```javascript
GM_xmlhttpRequest({
  method: 'GET',
  url: imageUrl,
  responseType: 'blob',
  headers: {
    'Referer': 'https://feishu.cn/'
  },
  onload: (res) => { /* ... */ }
});
```

### 5.3 图片块结构

```javascript
// 获取图片块中的图片
const imageBlock = document.querySelector('[data-block-type="image"]');
const imgSrc = imageBlock.querySelector('img')?.src;
```

---

## 6. 列表处理

飞书的列表项是**独立的块**，不像标准 HTML 那样嵌套在 `<ul>/<ol>` 中。

```html
<!-- 飞书 DOM（每项是独立块） -->
<div data-block-type="bullet">• 第一项</div>
<div data-block-type="bullet">• 第二项</div>
<div data-block-type="ordered">1. 第一项</div>
<div data-block-type="ordered">2. 第二项</div>
```

**转换策略**:
```javascript
// 需要合并连续的同类型列表项
// bullet → <ul><li>...</li></ul>
// ordered → <ol><li>...</li></ol>
```

---

## 7. UI 注入点

发布按钮可注入的位置：

| 选择器 | 说明 | 存在性 |
|--------|------|--------|
| `.note-title__share` | 分享按钮旁边 | ✅ 存在 |
| `.suite-share-btn--mr8` | 分享按钮容器 | ✅ 存在 |
| `.more-btn` | 更多按钮菜单 | ✅ 存在 |
| `.doc-toolbar` | 文档工具栏 | ⚠️ 可能不存在 |

**推荐**: 在 `.note-title__share` 按钮旁边注入发布按钮。

---

## 8. 完整解析流程

```javascript
function parseFeishuDocument() {
  // 1. 获取标题
  const title = document.querySelector('h1')?.textContent || '未命名文档';
  
  // 2. 获取所有内容块
  const blocks = document.querySelectorAll('[data-block-id]');
  
  // 3. 遍历解析
  let html = '';
  let currentList = null;
  
  for (const block of blocks) {
    const type = block.getAttribute('data-block-type');
    
    switch (type) {
      case 'text':
        html += closeList();
        html += `<p>${extractText(block)}</p>`;
        break;
        
      case 'h1': case 'h2': case 'h3':
      case 'h4': case 'h5': case 'h6':
        html += closeList();
        html += `<${type}>${extractText(block)}</${type}>`;
        break;
        
      case 'bullet':
        html += openList('ul');
        html += `<li>${extractText(block)}</li>`;
        break;
        
      case 'ordered':
        html += openList('ol');
        html += `<li>${extractText(block)}</li>`;
        break;
        
      case 'image':
        html += closeList();
        const imgSrc = block.querySelector('img')?.src;
        if (imgSrc) {
          html += `<img src="${imgSrc}" />`;
        }
        break;
        
      case 'quote':
        html += closeList();
        html += `<blockquote>${extractText(block)}</blockquote>`;
        break;
        
      case 'code':
        html += closeList();
        const code = block.querySelector('code, pre')?.textContent || '';
        html += `<pre><code>${escapeHtml(code)}</code></pre>`;
        break;
        
      case 'divider':
        html += closeList();
        html += '<hr />';
        break;
    }
  }
  
  html += closeList();
  
  return { title, html };
}
```

---

## 9. 注意事项

1. **SPA 路由**: 飞书是单页应用，需要使用 MutationObserver 监听 DOM 变化
2. **懒加载**: 长文档可能有懒加载，需要滚动触发加载
3. **DOM 结构可能变化**: 飞书前端更新可能改变选择器，需要做好错误处理
4. **企业内网**: 不同企业的飞书域名可能不同（如 `xxx.feishu.cn`）

---

## 10. Manifest 配置

```javascript
// ==UserScript==
// @name         飞书一键发微信
// @match        https://*.feishu.cn/docx/*
// @match        https://*.feishu.cn/wiki/*
// @match        https://*.feishu.cn/docs/*
// @match        https://*.larksuite.com/docx/*
// @match        https://*.larksuite.com/wiki/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_addStyle
// @connect      api.weixin.qq.com
// @connect      *.feishu.cn
// @connect      *.feishucdn.com
// ==/UserScript==
```
