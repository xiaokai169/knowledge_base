// 验证"正文专注编辑"流程:进入大编辑区 -> 保存并返回
import fs from 'node:fs'

const targets = await fetch('http://127.0.0.1:9222/json').then((r) => r.json())
const page = targets.find((t) => t.type === 'page')
if (!page) {
  console.error('未找到页面')
  process.exit(1)
}

const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
const exceptions = []
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m)
    pending.delete(m.id)
  } else if (m.method === 'Runtime.exceptionThrown') {
    exceptions.push(m.params?.exceptionDetails?.exception?.description ?? 'exception')
  }
}
await new Promise((r) => (ws.onopen = r))
const send = (method, params = {}) =>
  new Promise((res) => {
    const i = ++id
    pending.set(i, res)
    ws.send(JSON.stringify({ id: i, method, params }))
  })
const ev = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  return r.result?.result?.value
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

await send('Runtime.enable')
await send('Page.enable')

const opened = await ev(`(() => {
  const els = [...document.querySelectorAll('button,[role="button"]')]
  const el = els.find(x => /编辑内容|填写内容|点击填写正文内容|点击打开大编辑区/.test(x.textContent || ''))
  if (!el) return false
  el.click(); return true
})()`)
console.log('找到并点击正文入口 :', opened)
await sleep(600)
console.log('进入专注编辑       :', await ev('document.body.innerText.includes("保存并返回")'))
console.log('编辑器高度 >= 600  :', await ev('(() => { const p=document.querySelector(".focus-editor .ProseMirror")||document.querySelector(".focus-editor textarea"); return p ? Math.round(p.getBoundingClientRect().height) : -1 })()'))

const shot = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync('tmp-focus.png', Buffer.from(shot.result.data, 'base64'))

const saved = await ev(`(() => { const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').includes('保存并返回')); if(b){b.click(); return true} return false })()`)
console.log('点击保存并返回     :', saved)
await sleep(500)
console.log('回到配置页         :', await ev('!document.body.innerText.includes("保存并返回")'))
console.log('异常               :', exceptions.length ? JSON.stringify(exceptions.slice(0, 3)) : 'none')
ws.close()
