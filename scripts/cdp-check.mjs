// 通过 Chrome DevTools Protocol 检查运行中的应用:渲染、preload、交互、异常
import fs from 'node:fs'

const port = process.env.CDP_PORT || '9222'
const targets = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json())
const page = targets.find((t) => t.type === 'page')
if (!page) {
  console.error('未找到页面目标')
  process.exit(1)
}

const ws = new WebSocket(page.webSocketDebuggerUrl)
let nextId = 0
const pending = new Map()
const exceptions = []

ws.onmessage = (e) => {
  const msg = JSON.parse(e.data)
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg)
    pending.delete(msg.id)
  } else if (msg.method === 'Runtime.exceptionThrown') {
    exceptions.push(msg.params?.exceptionDetails?.exception?.description ?? 'exception')
  }
}

await new Promise((resolve) => {
  ws.onopen = resolve
})

const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++nextId
    pending.set(id, resolve)
    ws.send(JSON.stringify({ id, method, params }))
  })

await send('Runtime.enable')
await send('Log.enable')
await send('Page.enable')

const ev = async (expression) => {
  const r = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true
  })
  if (r.result?.exceptionDetails) {
    return `[EXCEPTION] ${r.result.exceptionDetails.exception?.description ?? ''}`
  }
  return r.result?.result?.value
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

console.log('title       :', await ev('document.title'))
console.log('typeof api  :', await ev('typeof window.api'))
console.log('api keys    :', JSON.stringify(await ev('window.api ? Object.keys(window.api) : null')))
console.log('card count  :', await ev('document.querySelectorAll("h3").length'))
console.log('visible text:', (await ev('document.body.innerText'))?.slice(0, 160)?.replace(/\n/g, ' '))

const clickedNew = await ev(
  `(() => { const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').includes('新建笔记')); if(b){b.click(); return true} return false })()`
)
console.log('click 新建  :', clickedNew)
await sleep(500)
console.log(
  '弹窗出现    :',
  await ev('document.body.innerText.includes("用 AI 整理") && document.body.innerText.includes("空白创建")')
)
const shot1 = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync('tmp-cdp-new.png', Buffer.from(shot1.result.data, 'base64'))

// 关闭弹窗,打开设置
await ev(`(() => { const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').includes('AI 设置')); if(b){b.click(); return true} return false })()`)
await sleep(400)
console.log('设置出现    :', await ev('document.body.innerText.includes("接口地址")'))
const shot2 = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync('tmp-cdp-settings.png', Buffer.from(shot2.result.data, 'base64'))

console.log('exceptions  :', exceptions.length ? JSON.stringify(exceptions.slice(0, 4)) : 'none')
ws.close()
