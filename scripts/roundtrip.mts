import { parseNote, serializeNote, type Note } from '../src/shared/note.ts'

const note: Note = {
  id: 'demo-0001',
  title: '如何让知识库跑起来',
  type: 'method',
  tags: ['知识管理', '工作流'],
  source: 'https://example.com/article',
  date: '2026-12-02',
  status: 'usable',
  value: '这条能帮我回答如何缩短收集与检索之间的路径。',
  body:
    '## 核心\n\n用自己的话复述。\n\n> 引用原文并注明出处。\n\n- 要点一\n- 要点二\n\n正文里可以写 [[另一条笔记]] 作为链接。',
  relations: ['另一条笔记', '未创建的笔记'],
  reuseLog: [
    { date: '2026-12-02', text: '用于搭建个人知识库，补充了模板字段。' },
    { date: '', text: '无日期的记录' }
  ],
  createdAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z'
}

const md = serializeNote(note)
console.log('======== 序列化结果 ========')
console.log(md)
console.log('======== 解析回来 ========')
const parsed = parseNote(md, note.id)
const checks: [string, boolean][] = [
  ['标题', parsed.title === note.title],
  ['类型', parsed.type === note.type],
  ['状态', parsed.status === note.status],
  ['标签', JSON.stringify(parsed.tags) === JSON.stringify(note.tags)],
  ['来源', parsed.source === note.source],
  ['日期', parsed.date === note.date],
  ['价值句', parsed.value === note.value],
  ['正文', parsed.body === note.body],
  ['关联', JSON.stringify(parsed.relations) === JSON.stringify(note.relations)],
  ['复用记录', JSON.stringify(parsed.reuseLog) === JSON.stringify(note.reuseLog)]
]
console.log(JSON.stringify(parsed, null, 2))
const failed = checks.filter(([, ok]) => !ok)
console.log('\n======== 校验 ========')
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`)
if (failed.length) {
  console.error('\n有字段未通过往返校验')
  process.exit(1)
}
console.log('\n全部通过 ✅')
