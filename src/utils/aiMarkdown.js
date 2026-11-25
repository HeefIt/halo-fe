import { Marked, marked } from 'marked'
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
    code({ text, lang }) {
      const normalizedLang = (lang || '').trim().toLowerCase()
      const hasLanguage = normalizedLang && hljs.getLanguage(normalizedLang)
      const languageLabel = hasLanguage ? normalizedLang : (normalizedLang || 'text')
      const highlightedCode = hasLanguage
        ? hljs.highlight(text, { language: normalizedLang }).value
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
 * @param {{ practiceAnalysis?: boolean }} options 是否修正刷题解析的章节标题
 * @returns {string} 安全 HTML
 */
export function renderAiMarkdown(content, { practiceAnalysis = false } = {}) {
  if (!content) {
    return ''
  }
  const parser = practiceAnalysis ? practiceAnalysisMarkdown : marked
  return DOMPurify.sanitize(parser.parse(content))
}
