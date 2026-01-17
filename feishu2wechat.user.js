// ==UserScript==
// @name         飞书文档一键发布微信公众号
// @namespace    feishu-to-wechat
// @version      2.0.1
// @description  在飞书文档页面添加"发布到微信"按钮，一键发布到微信公众号
// @author       Feishu2WeChat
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
// @grant        GM_setClipboard
// @connect      api.weixin.qq.com
// @connect      *.feishu.cn
// @connect      *.feishucdn.com
// @connect      *
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    // ============================================================
    //                        配置模块
    // ============================================================
    const Config = {
        get: (key, defaultValue = null) => {
            const val = GM_getValue(key);
            return val !== undefined ? val : defaultValue;
        },
        set: (key, value) => GM_setValue(key, value),
        getWechatCredentials: () => ({
            appId: GM_getValue('wechat_appid', ''),
            appSecret: GM_getValue('wechat_secret', '')
        }),
        setWechatCredentials: (appId, appSecret) => {
            GM_setValue('wechat_appid', appId);
            GM_setValue('wechat_secret', appSecret);
        },
        isConfigured: () => {
            const { appId, appSecret } = Config.getWechatCredentials();
            return appId && appSecret;
        }
    };

    // ============================================================
    //                        样式注入
    // ============================================================
    GM_addStyle(`
    .f2w-publish-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; background: linear-gradient(135deg, #07C160 0%, #06AD56 100%); color: white; border: none; border-radius: 6px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s ease; box-shadow: 0 2px 8px rgba(7, 193, 96, 0.3); }
    .f2w-publish-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(7, 193, 96, 0.4); }
    .f2w-publish-btn.loading { opacity: 0.7; pointer-events: none; }
    .f2w-modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.5); display: flex; align-items: center; justify-content: center; z-index: 99999; backdrop-filter: blur(4px); }
    .f2w-modal { background: white; border-radius: 12px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3); max-width: 600px; width: 90%; max-height: 85vh; overflow: hidden; animation: f2w-modal-in 0.25s ease; }
    @keyframes f2w-modal-in { from { opacity: 0; transform: scale(0.95) translateY(-20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    .f2w-modal-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #eee; }
    .f2w-modal-title { font-size: 18px; font-weight: 600; color: #333; margin: 0; }
    .f2w-modal-close { width: 32px; height: 32px; border: none; background: #f5f5f5; border-radius: 50%; cursor: pointer; font-size: 18px; color: #666; display: flex; align-items: center; justify-content: center; }
    .f2w-modal-close:hover { background: #eee; color: #333; }
    .f2w-modal-body { padding: 20px; overflow-y: auto; max-height: 60vh; }
    .f2w-modal-footer { display: flex; gap: 12px; justify-content: flex-end; padding: 16px 20px; border-top: 1px solid #eee; background: #fafafa; }
    .f2w-form-group { margin-bottom: 16px; }
    .f2w-form-label { display: block; font-size: 14px; font-weight: 500; color: #333; margin-bottom: 6px; }
    .f2w-form-input { width: 100%; padding: 10px 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 14px; box-sizing: border-box; }
    .f2w-form-input:focus { outline: none; border-color: #07C160; }
    .f2w-form-textarea { min-height: 80px; resize: vertical; }
    .f2w-form-hint { font-size: 12px; color: #999; margin-top: 4px; }
    .f2w-btn { padding: 10px 20px; border: none; border-radius: 6px; font-size: 14px; font-weight: 500; cursor: pointer; }
    .f2w-btn-primary { background: linear-gradient(135deg, #07C160 0%, #06AD56 100%); color: white; }
    .f2w-btn-secondary { background: #f5f5f5; color: #333; }
    .f2w-btn-copy { background: linear-gradient(135deg, #1890ff 0%, #096dd9 100%); color: white; }
    .f2w-preview { border: 1px solid #eee; border-radius: 8px; padding: 20px; background: #fafafa; max-height: 300px; overflow-y: auto; margin-bottom: 16px; }
    .f2w-preview h1, .f2w-preview h2, .f2w-preview h3 { color: #333; margin: 16px 0 8px; }
    .f2w-preview p { color: #555; line-height: 1.8; margin: 8px 0; }
    .f2w-preview img { max-width: 100%; border-radius: 4px; margin: 8px 0; }
    .f2w-preview blockquote { border-left: 4px solid #07C160; padding-left: 16px; margin: 12px 0; color: #666; }
    .f2w-preview pre { background: #282c34; color: #abb2bf; padding: 16px; border-radius: 6px; overflow-x: auto; }
    .f2w-progress { margin: 16px 0; }
    .f2w-progress-bar { height: 8px; background: #eee; border-radius: 4px; overflow: hidden; }
    .f2w-progress-fill { height: 100%; background: linear-gradient(90deg, #07C160, #06AD56); border-radius: 4px; transition: width 0.3s; }
    .f2w-progress-text { font-size: 12px; color: #666; margin-top: 8px; text-align: center; }
    .f2w-toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); padding: 12px 24px; border-radius: 8px; font-size: 14px; z-index: 100000; animation: f2w-toast-in 0.3s ease; }
    @keyframes f2w-toast-in { from { opacity: 0; transform: translateX(-50%) translateY(-20px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
    .f2w-toast-success { background: #07C160; color: white; }
    .f2w-toast-error { background: #ff4d4f; color: white; }
    .f2w-toast-info { background: #1890ff; color: white; }
    `);

    // ============================================================
    //                        工具函数
    // ============================================================
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function extractDigest(html) {
        const div = document.createElement('div');
        div.innerHTML = html;
        return (div.textContent || '').substring(0, 54).replace(/\s+/g, ' ').trim();
    }

    // ============================================================
    //                        UI 模块
    // ============================================================
    const UI = {
        toast: (message, type = 'info', duration = 3000) => {
            const existing = document.querySelector('.f2w-toast');
            if (existing) existing.remove();
            const toast = document.createElement('div');
            toast.className = `f2w-toast f2w-toast-${type}`;
            toast.textContent = message;
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), duration);
        },

        createModal: (title, content, buttons = []) => {
            const overlay = document.createElement('div');
            overlay.className = 'f2w-modal-overlay';
            overlay.innerHTML = `
                <div class="f2w-modal">
                    <div class="f2w-modal-header">
                        <h3 class="f2w-modal-title">${title}</h3>
                        <button class="f2w-modal-close">×</button>
                    </div>
                    <div class="f2w-modal-body">${content}</div>
                    <div class="f2w-modal-footer"></div>
                </div>
            `;
            const modal = overlay.querySelector('.f2w-modal');
            const footer = overlay.querySelector('.f2w-modal-footer');
            buttons.forEach(btn => {
                const button = document.createElement('button');
                button.className = `f2w-btn f2w-btn-${btn.type || 'secondary'}`;
                button.textContent = btn.text;
                button.onclick = () => btn.onClick && btn.onClick(modal, overlay);
                footer.appendChild(button);
            });
            overlay.querySelector('.f2w-modal-close').onclick = () => overlay.remove();
            overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
            document.body.appendChild(overlay);
            return { modal, overlay };
        },

        showConfigModal: () => {
            const { appId, appSecret } = Config.getWechatCredentials();
            UI.createModal('公众号配置', `
                <div class="f2w-form-group">
                    <label class="f2w-form-label">公众号 AppID</label>
                    <input type="text" class="f2w-form-input" id="f2w-appid" value="${appId}" placeholder="请输入 AppID">
                    <div class="f2w-form-hint">在微信公众平台 → 设置与开发 → 基本配置 中获取</div>
                </div>
                <div class="f2w-form-group">
                    <label class="f2w-form-label">公众号 AppSecret</label>
                    <input type="password" class="f2w-form-input" id="f2w-secret" value="${appSecret}" placeholder="请输入 AppSecret">
                </div>
            `, [
                { text: '取消', type: 'secondary', onClick: (m, o) => o.remove() },
                {
                    text: '保存配置', type: 'primary',
                    onClick: (modal, overlay) => {
                        const newAppId = modal.querySelector('#f2w-appid').value.trim();
                        const newSecret = modal.querySelector('#f2w-secret').value.trim();
                        if (!newAppId || !newSecret) { UI.toast('请填写完整的配置信息', 'error'); return; }
                        Config.setWechatCredentials(newAppId, newSecret);
                        UI.toast('配置保存成功', 'success');
                        overlay.remove();
                    }
                }
            ]);
        },

        showPreviewModal: (title, html, images) => {
            UI.createModal('发布到微信公众号', `
                <div class="f2w-form-group">
                    <label class="f2w-form-label">文章标题</label>
                    <input type="text" class="f2w-form-input" id="f2w-title" value="${escapeHtml(title)}">
                </div>
                <div class="f2w-form-group">
                    <label class="f2w-form-label">文章摘要</label>
                    <textarea class="f2w-form-input f2w-form-textarea" id="f2w-digest" placeholder="留空则自动提取前54字">${extractDigest(html)}</textarea>
                </div>
                <div class="f2w-form-group">
                    <label class="f2w-form-label">内容预览</label>
                    <div class="f2w-preview" id="f2w-preview">${html}</div>
                </div>
                <div class="f2w-progress" id="f2w-progress" style="display:none;">
                    <div class="f2w-progress-bar"><div class="f2w-progress-fill" id="f2w-progress-fill" style="width:0%"></div></div>
                    <div class="f2w-progress-text" id="f2w-progress-text">准备中...</div>
                </div>
            `, [
                { text: '取消', type: 'secondary', onClick: (m, o) => o.remove() },
                {
                    text: '📋 复制 HTML', type: 'copy',
                    onClick: (modal) => {
                        const finalTitle = modal.querySelector('#f2w-title').value;
                        const styledHtml = StyleEngine.applyWechatStyle(html, finalTitle);
                        GM_setClipboard(styledHtml, 'text');
                        UI.toast('HTML 已复制到剪贴板', 'success');
                    }
                },
                {
                    text: '📤 发布草稿', type: 'primary',
                    onClick: async (modal, overlay) => {
                        const finalTitle = modal.querySelector('#f2w-title').value;
                        const digest = modal.querySelector('#f2w-digest').value;
                        try {
                            await App.publish(finalTitle, html, digest, images, modal);
                            UI.toast('发布成功！请到微信公众平台查看草稿', 'success');
                            setTimeout(() => overlay.remove(), 2000);
                        } catch (error) {
                            UI.toast('发布失败: ' + error.message, 'error');
                        }
                    }
                }
            ]);
        },

        updateProgress: (percent, text) => {
            const progress = document.getElementById('f2w-progress');
            const fill = document.getElementById('f2w-progress-fill');
            const textEl = document.getElementById('f2w-progress-text');
            if (progress) progress.style.display = 'block';
            if (fill) fill.style.width = percent + '%';
            if (textEl) textEl.textContent = text;
        },

        injectPublishButton: () => {
            if (document.querySelector('.f2w-publish-btn')) return;
            const btn = document.createElement('button');
            btn.className = 'f2w-publish-btn';
            btn.innerHTML = '📤 发布到微信';
            btn.onclick = App.handlePublish;
            btn.style.cssText = 'position:fixed;top:12px;right:200px;z-index:99999;';
            document.body.appendChild(btn);
            console.log('[F2W] 按钮已注入');
        }
    };

    // ============================================================
    //                        飞书解析模块
    // ============================================================
    const FeishuParser = {
        extractTitle: () => {
            const selectors = ['h1.page-block-content', '[data-block-type="page"] h1', '.doc-title', 'h1'];
            for (const sel of selectors) {
                const el = document.querySelector(sel);
                if (el && el.textContent.trim()) return el.textContent.trim();
            }
            return '未命名文档';
        },

        getScrollContainer: () => {
            // 尝试更多可能的滚动容器选择器
            const selectors = [
                '.catalog-and-content',      // Wiki 页面
                '.wiki-content',             // Wiki 内容区
                '.docx-editor',              // Docx 编辑器
                '.bear-web-x-container',     // 通用容器
                '.editor-container',         // 编辑器容器
                '[data-block-type="page"]',  // 页面块本身
                '.doc-content-container',    // 文档内容容器
                'main',                      // HTML5 主内容
            ];
            for (const sel of selectors) {
                const el = document.querySelector(sel);
                if (el && el.scrollHeight > el.clientHeight + 50) {
                    console.log('[F2W] 找到滚动容器:', sel, 'scrollHeight:', el.scrollHeight);
                    return el;
                }
            }
            console.log('[F2W] 使用 document.documentElement 作为滚动容器');
            return document.documentElement;
        },

        // 边滚动边收集 - 增强版
        parseDocument: async () => {
            const scrollContainer = FeishuParser.getScrollContainer();
            const collectedBlocks = new Map();
            let totalCollected = 0;

            const collectVisibleBlocks = () => {
                let newCount = 0;
                document.querySelectorAll('[data-block-type]').forEach(block => {
                    const blockId = block.getAttribute('data-block-id');
                    const blockType = block.getAttribute('data-block-type');

                    // 跳过页面根节点
                    if (blockType === 'page') return;

                    // 已收集过则跳过
                    if (blockId && collectedBlocks.has(blockId)) return;

                    // 跳过容器块的内部子块（由容器块处理）
                    const parentContainer = block.parentElement?.closest(
                        '[data-block-type="callout"], [data-block-type="quote_container"], [data-block-type="grid"]'
                    );
                    if (parentContainer && parentContainer !== block) return;

                    const key = blockId || `block-${collectedBlocks.size}-${Date.now()}`;
                    try {
                        collectedBlocks.set(key, {
                            type: blockType,
                            html: FeishuParser.convertBlockToHtml(block),
                            images: FeishuParser.extractBlockImages(block)
                        });
                        newCount++;
                    } catch (e) {
                        console.warn('[F2W] 块转换失败:', blockType, e);
                    }
                });
                totalCollected += newCount;
                return newCount;
            };

            console.log('[F2W] 开始解析文档...');
            UI.updateProgress(5, '开始扫描文档...');

            // 第一遍：滚动到顶部，收集初始内容
            scrollContainer.scrollTop = 0;
            await new Promise(r => setTimeout(r, 800));
            collectVisibleBlocks();
            console.log('[F2W] 初始收集:', collectedBlocks.size, '块');

            // 第二遍：向下滚动收集
            const scrollStep = Math.max(scrollContainer.clientHeight * 0.6, 400);
            let scrollCount = 0;
            let lastScrollTop = -1;
            let noProgressCount = 0;

            while (scrollCount < 100) { // 最多滚动 100 次
                const beforeScroll = scrollContainer.scrollTop;
                scrollContainer.scrollTop += scrollStep;
                await new Promise(r => setTimeout(r, 500)); // 等待更长时间

                const newBlocks = collectVisibleBlocks();
                scrollCount++;

                UI.updateProgress(
                    5 + Math.min(scrollCount * 0.8, 70),
                    `扫描中... (${collectedBlocks.size} 块, 滚动 ${scrollCount} 次)`
                );

                // 检查是否到达底部
                const currentScrollTop = scrollContainer.scrollTop;
                const atBottom = currentScrollTop + scrollContainer.clientHeight >= scrollContainer.scrollHeight - 30;

                // 滚动位置没有变化（已到底）
                if (Math.abs(currentScrollTop - beforeScroll) < 5) {
                    noProgressCount++;
                    console.log('[F2W] 滚动无进展，计数:', noProgressCount);
                    if (noProgressCount >= 3) {
                        console.log('[F2W] 连续 3 次无进展，认为已到底部');
                        break;
                    }
                } else {
                    noProgressCount = 0;
                }

                if (atBottom && newBlocks === 0) {
                    console.log('[F2W] 已到达底部且无新块');
                    break;
                }

                lastScrollTop = currentScrollTop;
            }

            console.log('[F2W] 滚动结束，共滚动', scrollCount, '次');

            // 第三遍：滚动回顶部，再次收集（确保没遗漏）
            scrollContainer.scrollTop = 0;
            await new Promise(r => setTimeout(r, 300));

            console.log('[F2W] 最终收集到', collectedBlocks.size, '个块');
            UI.updateProgress(80, `处理 ${collectedBlocks.size} 个内容块...`);

            let html = '';
            let listType = null;
            const allImages = [];

            for (const [, data] of collectedBlocks) {
                if (data.type !== 'bullet' && data.type !== 'ordered' && listType) {
                    html += listType === 'bullet' ? '</ul>' : '</ol>';
                    listType = null;
                }
                if (data.type === 'bullet' && listType !== 'bullet') {
                    if (listType) html += '</ol>';
                    html += '<ul>';
                    listType = 'bullet';
                }
                if (data.type === 'ordered' && listType !== 'ordered') {
                    if (listType) html += '</ul>';
                    html += '<ol>';
                    listType = 'ordered';
                }
                html += data.html;
                allImages.push(...data.images);
            }
            if (listType) html += listType === 'bullet' ? '</ul>' : '</ol>';

            console.log('[F2W] HTML 长度:', html.length);
            return { html, images: allImages };
        },

        convertBlockToHtml: (block) => {
            const type = block.getAttribute('data-block-type');

            // 跳过不需要转换的块类型
            const skipTypes = [
                'video', 'media', 'embed', 'iframe',     // 视频/嵌入
                'bitable', 'sheet', 'mindnote',          // 多维表格/思维导图
                'docx', 'wiki_catalog', 'catalog',       // 文档链接/目录
                'synced_source', 'synced_block',         // 同步块
                'comment', 'reaction',                    // 评论/反应
                'chat_card', 'jira', 'okr',              // 第三方卡片
            ];
            if (skipTypes.includes(type)) {
                console.log('[F2W] 跳过块类型:', type);
                return '';
            }

            // 目录块特殊处理 - 生成简单提示
            if (type === 'toc' || type === 'table_of_contents') {
                return '<p style="color:#999;text-align:center;font-size:14px;">📑 <em>目录请在微信公众号中查看</em></p>';
            }

            const content = FeishuParser.extractBlockContent(block);

            if (type === 'text') return content.trim() ? `<p>${content}</p>` : '';
            if (type.startsWith('heading')) {
                const level = Math.min(parseInt(type.replace('heading', '')) || 2, 6);
                return content.trim() ? `<h${level}>${content}</h${level}>` : '';
            }
            if (type === 'bullet' || type === 'ordered') return `<li>${content}</li>`;
            if (type === 'image' || type === 'isv') {
                const img = block.querySelector('img');
                return img?.src && !img.src.includes('data:') ? `<p><img src="${img.src}" /></p>` : '';
            }
            if (type === 'code' || type === 'code_block' || type === 'codeblock' || type.includes('code')) {
                // 尝试多种选择器提取代码内容
                const aceLines = block.querySelectorAll('.ace-line');
                const codeContent = block.querySelector('code, pre, .code-content, [class*="code"]');
                let text = '';

                if (aceLines.length > 0) {
                    text = Array.from(aceLines).map(l => l.textContent).join('\n');
                } else if (codeContent) {
                    text = codeContent.textContent;
                } else {
                    text = block.textContent;
                }

                console.log('[F2W] 代码块:', type, '内容长度:', text.length);
                return text.trim() ? `<pre style="background:#f6f8fa;padding:16px;border-radius:6px;overflow-x:auto;"><code>${escapeHtml(text)}</code></pre>` : '';
            }
            if (type === 'quote' || type === 'quote_container') return content.trim() ? `<blockquote>${content}</blockquote>` : '';
            if (type === 'callout') {
                const bgEl = block.querySelector('.callout-block, [class*="callout"]') || block;
                const bg = getComputedStyle(bgEl).backgroundColor || 'rgba(255,246,217,1)';
                return content.trim() ? `<blockquote style="background-color:${bg};border-left:4px solid #faad14;padding:12px 16px;margin:16px 0;border-radius:4px;">${content}</blockquote>` : '';
            }
            if (type === 'divider') return '<hr />';
            if (type === 'file' || type === 'attachment') {
                const name = block.querySelector('.file-name')?.textContent || block.textContent?.trim() || '附件';
                return `<p>📎 <em>${escapeHtml(name)}</em></p>`;
            }
            if (type === 'table') {
                const table = block.querySelector('table');
                if (table) {
                    const clone = table.cloneNode(true);
                    clone.querySelectorAll('*').forEach(el => { el.removeAttribute('data-block-id'); el.removeAttribute('data-block-type'); });
                    return clone.outerHTML;
                }
            }

            // 未知块类型 - 记录并尝试提取内容
            if (content.trim() && content.length > 1) {
                console.log('[F2W] 未知块类型:', type, '内容预览:', content.substring(0, 50));
                return `<p>${content}</p>`;
            }
            return '';
        },

        extractBlockContent: (block) => {
            const aceLines = block.querySelectorAll('.ace-line');
            if (aceLines.length > 0) return Array.from(aceLines).map(line => FeishuParser.processInlineElements(line)).join('<br/>');
            const zone = block.querySelector('.zone-container');
            if (zone) return FeishuParser.processInlineElements(zone);
            return FeishuParser.processInlineElements(block);
        },

        processInlineElements: (element) => {
            let result = '';
            for (const node of element.childNodes) {
                if (node.nodeType === Node.TEXT_NODE) { result += escapeHtml(node.textContent); continue; }
                if (node.nodeType !== Node.ELEMENT_NODE) continue;
                const el = node;
                const tag = el.tagName.toLowerCase();
                if (tag === 'a') { result += `<a href="${el.getAttribute('href') || '#'}">${FeishuParser.processInlineElements(el)}</a>`; continue; }
                if (tag === 'img') { result += `<img src="${el.src}" />`; continue; }
                if (el.classList.contains('inline-code')) { result += `<code>${escapeHtml(el.textContent)}</code>`; continue; }
                let content = FeishuParser.processInlineElements(el);
                const computed = getComputedStyle(el);
                if (parseInt(computed.fontWeight) >= 600) content = `<strong>${content}</strong>`;
                if (computed.fontStyle === 'italic') content = `<em>${content}</em>`;
                if ((computed.textDecorationLine || computed.textDecoration).includes('underline')) content = `<u>${content}</u>`;
                if ((computed.textDecorationLine || computed.textDecoration).includes('line-through')) content = `<s>${content}</s>`;
                const color = computed.color;
                if (color && !color.match(/^rgba?\s*\(\s*0\s*,\s*0\s*,\s*0/)) content = `<span style="color:${color}">${content}</span>`;
                const bg = computed.backgroundColor;
                if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') content = `<span style="background-color:${bg}">${content}</span>`;
                result += content;
            }
            return result;
        },

        extractBlockImages: (block) => {
            const images = [];
            block.querySelectorAll('img').forEach(img => { if (img.src && !img.src.includes('data:')) images.push(img.src); });
            return images;
        }
    };

    // ============================================================
    //                        样式引擎
    // ============================================================
    const StyleEngine = {
        applyWechatStyle: (html, title) => {
            const styles = `
/* 基础排版 */
body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    line-height: 2;
    color: #2c3e50;
    max-width: 677px;
    margin: 0 auto;
    padding: 32px 20px;
    font-size: 16px;
    letter-spacing: 0.5px;
}

/* 标题层级 */
h1, h2, h3, h4 {
    font-weight: 700;
    color: #1a1a2e;
    margin-top: 2em;
    margin-bottom: 0.8em;
}
h1 {
    font-size: 26px;
    text-align: center;
    padding-bottom: 16px;
    border-bottom: 2px solid #07C160;
    margin-bottom: 1.5em;
}
h2 {
    font-size: 22px;
    padding-left: 12px;
    border-left: 4px solid #07C160;
    margin-top: 2.5em;
}
h3 {
    font-size: 18px;
    color: #34495e;
}

/* 段落 */
p {
    margin: 1.5em 0;
    text-align: justify;
}

/* 图片 */
img {
    max-width: 100%;
    height: auto;
    border-radius: 8px;
    margin: 20px auto;
    display: block;
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

/* 引用块 */
blockquote {
    border-left: 4px solid #07C160;
    background: linear-gradient(to right, #f0fff4, #ffffff);
    padding: 16px 20px;
    margin: 1.5em 0;
    color: #555;
    border-radius: 0 8px 8px 0;
    font-style: italic;
}

/* 代码块 */
pre {
    background: linear-gradient(135deg, #1e1e2e 0%, #2d2d44 100%);
    color: #e0e0e0;
    padding: 20px 24px;
    border-radius: 10px;
    overflow-x: auto;
    margin: 1.5em 0;
    font-size: 14px;
    line-height: 1.6;
    box-shadow: 0 4px 16px rgba(0,0,0,0.15);
    white-space: pre-wrap;
    word-wrap: break-word;
    word-break: break-all;
}
code {
    font-family: "SF Mono", Consolas, "Liberation Mono", Menlo, monospace;
    background: #f1f3f4;
    padding: 3px 8px;
    border-radius: 4px;
    font-size: 0.9em;
    color: #e74c3c;
}
pre code {
    background: none;
    padding: 0;
    color: #e0e0e0;
}

/* 列表 */
ul, ol {
    padding-left: 1.5em;
    margin: 1.5em 0;
}
li {
    margin: 0.8em 0;
    line-height: 1.8;
}
li::marker {
    color: #07C160;
}

/* 链接 */
a {
    color: #07C160;
    text-decoration: none;
    border-bottom: 1px dashed #07C160;
    transition: all 0.2s;
}
a:hover {
    border-bottom-style: solid;
}

/* 分割线 */
hr {
    border: none;
    height: 1px;
    background: linear-gradient(to right, transparent, #ddd, transparent);
    margin: 2.5em 0;
}

/* 表格 */
table {
    width: 100%;
    border-collapse: collapse;
    margin: 1.5em 0;
    font-size: 15px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.06);
    border-radius: 8px;
    overflow: hidden;
}
th, td {
    padding: 12px 16px;
    text-align: left;
    border-bottom: 1px solid #eee;
}
th {
    background: linear-gradient(135deg, #07C160 0%, #06AD56 100%);
    color: white;
    font-weight: 600;
}
tr:nth-child(even) {
    background: #f9fafb;
}
tr:hover {
    background: #f0fff4;
}

/* 强调文字 */
strong {
    color: #1a1a2e;
    font-weight: 600;
}
em {
    color: #666;
}
`;
            return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${escapeHtml(title)}</title><style>${styles.replace(/\n/g, '').replace(/\s+/g, ' ')}</style></head><body>${html}</body></html>`;
        }
    };

    // ============================================================
    //                        微信 API
    // ============================================================
    const WechatAPI = {
        getAccessToken: async () => {
            const { appId, appSecret } = Config.getWechatCredentials();
            if (!appId || !appSecret) throw new Error('请先配置公众号 AppID 和 AppSecret');
            return new Promise((resolve, reject) => {
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appId}&secret=${appSecret}`,
                    onload: (res) => {
                        const data = JSON.parse(res.responseText);
                        if (data.access_token) resolve(data.access_token);
                        else reject(new Error(data.errmsg || '获取 token 失败'));
                    },
                    onerror: () => reject(new Error('网络请求失败'))
                });
            });
        },

        uploadImage: async (token, imageUrl) => {
            return new Promise((resolve, reject) => {
                // 第一步：下载图片
                GM_xmlhttpRequest({
                    method: 'GET',
                    url: imageUrl,
                    responseType: 'arraybuffer',
                    headers: { 'Referer': 'https://feishu.cn/' },
                    onload: (downloadRes) => {
                        if (downloadRes.status !== 200) {
                            reject(new Error('下载图片失败: ' + downloadRes.status));
                            return;
                        }

                        // 构造 multipart/form-data
                        const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substr(2);
                        const uint8Array = new Uint8Array(downloadRes.response);

                        // 构建请求体
                        let body = '';
                        body += '--' + boundary + '\r\n';
                        body += 'Content-Disposition: form-data; name="media"; filename="image.png"\r\n';
                        body += 'Content-Type: image/png\r\n\r\n';

                        // 组合字符串前缀 + 二进制数据 + 字符串后缀
                        const prefix = new TextEncoder().encode(body);
                        const suffix = new TextEncoder().encode('\r\n--' + boundary + '--\r\n');

                        const combined = new Uint8Array(prefix.length + uint8Array.length + suffix.length);
                        combined.set(prefix, 0);
                        combined.set(uint8Array, prefix.length);
                        combined.set(suffix, prefix.length + uint8Array.length);

                        // 第二步：上传到微信
                        GM_xmlhttpRequest({
                            method: 'POST',
                            url: `https://api.weixin.qq.com/cgi-bin/material/add_material?access_token=${token}&type=image`,
                            headers: {
                                'Content-Type': 'multipart/form-data; boundary=' + boundary
                            },
                            data: combined,
                            responseType: 'json',
                            onload: (uploadRes) => {
                                const data = uploadRes.response || JSON.parse(uploadRes.responseText);
                                console.log('[F2W] 图片上传响应:', data);
                                if (data.url) {
                                    resolve({ url: data.url, mediaId: data.media_id });
                                } else {
                                    reject(new Error(data.errmsg || '上传图片失败'));
                                }
                            },
                            onerror: (e) => reject(new Error('上传请求失败: ' + e.statusText))
                        });
                    },
                    onerror: () => reject(new Error('下载图片失败'))
                });
            });
        },

        createDraft: async (token, title, content, digest, thumbMediaId) => {
            return new Promise((resolve, reject) => {
                const article = {
                    title: title,
                    content: content,
                    digest: digest || '',
                    author: '',
                    content_source_url: '',
                    need_open_comment: 0,
                    only_fans_can_comment: 0
                };
                // 只有当有 thumbMediaId 时才添加
                if (thumbMediaId) article.thumb_media_id = thumbMediaId;

                GM_xmlhttpRequest({
                    method: 'POST',
                    url: `https://api.weixin.qq.com/cgi-bin/draft/add?access_token=${token}`,
                    data: JSON.stringify({ articles: [article] }),
                    headers: { 'Content-Type': 'application/json' },
                    onload: (res) => {
                        const data = JSON.parse(res.responseText);
                        if (data.media_id) resolve(data.media_id);
                        else reject(new Error(data.errmsg || '创建草稿失败'));
                    },
                    onerror: () => reject(new Error('网络请求失败'))
                });
            });
        },

        // 上传 Blob 图片（用于默认封面）
        uploadImageBlob: async (token, blob) => {
            return new Promise(async (resolve, reject) => {
                try {
                    const arrayBuffer = await blob.arrayBuffer();
                    const uint8Array = new Uint8Array(arrayBuffer);

                    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substr(2);

                    let body = '';
                    body += '--' + boundary + '\r\n';
                    body += 'Content-Disposition: form-data; name="media"; filename="cover.png"\r\n';
                    body += 'Content-Type: image/png\r\n\r\n';

                    const prefix = new TextEncoder().encode(body);
                    const suffix = new TextEncoder().encode('\r\n--' + boundary + '--\r\n');

                    const combined = new Uint8Array(prefix.length + uint8Array.length + suffix.length);
                    combined.set(prefix, 0);
                    combined.set(uint8Array, prefix.length);
                    combined.set(suffix, prefix.length + uint8Array.length);

                    GM_xmlhttpRequest({
                        method: 'POST',
                        url: `https://api.weixin.qq.com/cgi-bin/material/add_material?access_token=${token}&type=image`,
                        headers: {
                            'Content-Type': 'multipart/form-data; boundary=' + boundary
                        },
                        data: combined,
                        responseType: 'json',
                        onload: (uploadRes) => {
                            const data = uploadRes.response || JSON.parse(uploadRes.responseText);
                            if (data.url) {
                                resolve({ url: data.url, mediaId: data.media_id });
                            } else {
                                reject(new Error(data.errmsg || '上传封面失败'));
                            }
                        },
                        onerror: (e) => reject(new Error('上传请求失败: ' + e.statusText))
                    });
                } catch (e) {
                    reject(new Error('封面处理失败: ' + e.message));
                }
            });
        }
    };

    // ============================================================
    //                        应用主模块
    // ============================================================
    const App = {
        init: () => {
            console.log('[F2W] 飞书发布微信 v2.0.1 启动');
            setTimeout(() => UI.injectPublishButton(), 1500);
            setInterval(() => UI.injectPublishButton(), 3000);
            GM_registerMenuCommand('⚙️ 配置公众号', UI.showConfigModal);
            GM_registerMenuCommand('📤 发布到微信', App.handlePublish);
        },

        handlePublish: async () => {
            if (!Config.isConfigured()) { UI.showConfigModal(); return; }
            const btn = document.querySelector('.f2w-publish-btn');
            if (btn) btn.classList.add('loading');
            try {
                UI.toast('正在解析文档...', 'info');
                const title = FeishuParser.extractTitle();
                const { html, images } = await FeishuParser.parseDocument();
                if (!html.trim()) { UI.toast('未能提取到文档内容', 'error'); return; }
                UI.showPreviewModal(title, html, images);
            } catch (error) {
                console.error('[F2W] 解析失败:', error);
                UI.toast('解析失败: ' + error.message, 'error');
            } finally {
                if (btn) btn.classList.remove('loading');
            }
        },

        publish: async (title, html, digest, images) => {
            UI.updateProgress(20, '获取 Access Token...');
            const token = await WechatAPI.getAccessToken();

            let processedHtml = StyleEngine.applyWechatStyle(html, title);
            let thumbMediaId = '';

            if (images.length > 0) {
                UI.updateProgress(30, `上传图片 (0/${images.length})...`);
                for (let i = 0; i < images.length; i++) {
                    try {
                        const result = await WechatAPI.uploadImage(token, images[i]);
                        processedHtml = processedHtml.split(images[i]).join(result.url);
                        if (i === 0 && result.mediaId) thumbMediaId = result.mediaId;
                        UI.updateProgress(30 + (i + 1) / images.length * 50, `上传图片 (${i + 1}/${images.length})...`);
                    } catch (e) {
                        console.warn('[F2W] 图片上传失败:', images[i], e);
                    }
                }
            }

            // 如果没有封面，生成默认封面
            if (!thumbMediaId) {
                UI.updateProgress(75, '生成默认封面...');
                try {
                    const coverBlob = await App.generateDefaultCover(title);
                    const coverResult = await WechatAPI.uploadImageBlob(token, coverBlob);
                    if (coverResult.mediaId) thumbMediaId = coverResult.mediaId;
                    console.log('[F2W] 默认封面上传成功:', thumbMediaId);
                } catch (e) {
                    console.warn('[F2W] 默认封面生成失败:', e);
                }
            }

            UI.updateProgress(85, '创建草稿...');
            const mediaId = await WechatAPI.createDraft(token, title, processedHtml, digest, thumbMediaId);
            UI.updateProgress(100, '发布成功！');
            return mediaId;
        },

        // 生成默认封面图（使用 Canvas）
        generateDefaultCover: (title) => {
            const canvas = document.createElement('canvas');
            canvas.width = 900;
            canvas.height = 500;
            const ctx = canvas.getContext('2d');

            // 渐变背景
            const gradient = ctx.createLinearGradient(0, 0, 900, 500);
            gradient.addColorStop(0, '#07C160');
            gradient.addColorStop(1, '#06AD56');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 900, 500);

            // 标题文字
            ctx.fillStyle = 'white';
            ctx.font = 'bold 48px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // 标题换行处理
            const maxWidth = 800;
            const words = title.split('');
            let line = '';
            const lines = [];
            for (const char of words) {
                const testLine = line + char;
                if (ctx.measureText(testLine).width > maxWidth) {
                    lines.push(line);
                    line = char;
                } else {
                    line = testLine;
                }
            }
            lines.push(line);

            // 绘制多行标题
            const lineHeight = 60;
            const startY = 250 - (lines.length - 1) * lineHeight / 2;
            lines.forEach((l, i) => {
                ctx.fillText(l, 450, startY + i * lineHeight);
            });

            // 转为 Blob
            return new Promise(resolve => {
                canvas.toBlob(blob => resolve(blob), 'image/png');
            });
        }
    };

    App.init();
})();
