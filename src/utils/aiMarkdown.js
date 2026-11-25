import {Marked, marked} from 'marked'
import DOMPurify from 'dompurify'
import hljs from 'highlight.js'

const escapeHtml = (value = '') => value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

const aiMarkdownOptions = {
    gfm: true,
    breaks: true,
    renderer: {
        code({text, lang}) {
            const normalizedLang = (lang || '').trim().toLowerCase()
            const hasLanguage = normalizedLang && hljs.getLanguage(normalizedLang)
            const languageLabel = hasLanguage ? normalizedLang : (normalizedLang || 'text')
            const highlightedCode = hasLanguage
                ? hljs.highlight(text, {language: normalizedLang}).value
                : escapeHtml(text)

            return `
        <div class="ai-markdown__code-block">
          <div class="ai-markdown__code-head">
            <span>${languageLabel}</span>
          </div>
          <pre class="ai-markdown__pre"><code class="hljs ai-markdown__code language-${languageLabel}">${highlightedCode}</code></pre>
        </div>
      `
        }
    }
}

marked.use(aiMarkdownOptions)

const practiceHeading = /^ {0,3}(\\?)(#{1,6})([ \t]*)(结论|解题思路|易错点|相关知识点)/m
const practiceAnalysisMarkdown = new Marked(aiMarkdownOptions, {
    extensions: [{
        name: 'practiceAnalysisHeading',
        level: 'block',
        start(source) {
            return practiceHeading.exec(source)?.index
        },
        tokenizer(source) {
            const match = practiceHeading.exec(source)
            if (!match || match.index !== 0) {
                return
            }

            const [prefix, escape, hashes, spacing, title] = match
            const afterTitle = source.slice(prefix.length)
            const separator = /^(?:[ \t]*[：:][ \t]*|[ \t]+#+[ \t]*(?=\n|$)|[ \t]*)/.exec(afterTitle)[0]
            if (!escape && spacing && !/[：:]/.test(separator)) {
                return
            }

            // 仅消费标题和分隔符，余下的正文交给 Markdown 继续解析。
            return {
                type: 'heading',
                raw: prefix + separator,
                depth: hashes.length,
                text: title,
                tokens: this.lexer.inlineTokens(title)
            }
        }
    }]
})

/**
 * 统一处理 AI Markdown 输出，兼顾语法高亮与 XSS 清洗。
 * @param {string} content AI 返回内容
 * @param {{ practiceAnalysis?: boolean, textOnly?: boolean }} options 修正刷题解析标题或只保留非交互式排版
 * @returns {string} 安全 HTML
 */
export function renderAiMarkdown(content, {practiceAnalysis = false, textOnly = false} = {}) {
    if (!content) {
        return ''
    }
    const parser = practiceAnalysis ? practiceAnalysisMarkdown : marked
    const html = parser.parse(content)
    if (!textOnly) return DOMPurify.sanitize(html)

    // 学习搭子 V2 的正文仅保留排版，所有站内题目入口均由结构化题卡提供。
    return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: ['p', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'em', 'del', 'ul', 'ol', 'li',
            'blockquote', 'pre', 'code', 'div', 'span', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
        ALLOWED_ATTR: ['class', 'start'],
        ALLOW_DATA_ATTR: false,
        ALLOW_ARIA_ATTR: false
    })
}
