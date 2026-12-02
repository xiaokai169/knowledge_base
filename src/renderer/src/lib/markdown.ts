import { marked } from 'marked'
import TurndownService from 'turndown'

marked.setOptions({
  gfm: true,
  breaks: true
})

/** Markdown -> HTML(纯转换,不处理 wiki 链接),用于编辑器内容 */
export function markdownToHTML(md: string): string {
  if (!md) return ''
  return marked.parse(md, { async: false, gfm: true, breaks: true }) as string
}

/** HTML -> Markdown,用于编辑器保存 */
const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
  strongDelimiter: '**'
})
// 保留换行
turndown.addRule('lineBreak', {
  filter: 'br',
  replacement: () => '  \n'
})

export function htmlToMarkdown(html: string): string {
  if (!html) return ''
  return turndown.turndown(html).replace(/\n{3,}/g, '\n\n').trim()
}

/** 阅读态渲染:把 [[标题]] 转成可点击的 wiki 链接 */
export function renderReadingHTML(md: string): string {
  if (!md) return ''
  const html = marked.parse(md, { async: false, gfm: true, breaks: true }) as string
  return decorateWikiLinks(html)
}

function decorateWikiLinks(html: string): string {
  if (typeof window === 'undefined') return html
  const doc = new DOMParser().parseFromString(`<div id="__root">${html}</div>`, 'text/html')
  const root = doc.getElementById('__root')
  if (!root) return html

  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const textNodes: Text[] = []
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text)

  for (const node of textNodes) {
    const text = node.nodeValue ?? ''
    if (!text.includes('[[')) continue
    const parent = node.parentElement
    if (!parent) continue
    if (parent.closest('pre, code, a')) continue

    const parts = text.split(/(\[\[[^\]]+\]\])/g)
    const frag = doc.createDocumentFragment()
    let changed = false
    for (const part of parts) {
      const m = part.match(/^\[\[([^\]]+)\]\]$/)
      if (m) {
        const target = m[1].trim()
        const a = doc.createElement('a')
        a.className = 'wiki-link'
        a.setAttribute('data-wiki', target)
        a.setAttribute('href', '#')
        a.textContent = target
        frag.appendChild(a)
        changed = true
      } else if (part) {
        frag.appendChild(doc.createTextNode(part))
      }
    }
    if (changed) node.parentNode?.replaceChild(frag, node)
  }

  return root.innerHTML
}
