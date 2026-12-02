import { useRef } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import Placeholder from '@tiptap/extension-placeholder'
import EditorToolbar from './EditorToolbar'
import { htmlToMarkdown, markdownToHTML } from '../lib/markdown'

interface Props {
  markdown: string
  onChange: (markdown: string) => void
}

export default function RichEditor({ markdown, onChange }: Props): JSX.Element {
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: { levels: [2, 3] }
        }),
        Underline,
        Link.configure({
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' }
        }),
        Placeholder.configure({
          placeholder:
            '用自己的话复述核心内容；引用原文放进引用块，并注明出处。支持 Markdown，可用 [[标题]] 关联其它笔记。'
        })
      ],
      content: markdownToHTML(markdown),
      editorProps: {
        attributes: {
          class: 'note-prose'
        }
      },
      onUpdate: ({ editor }) => {
        onChangeRef.current(htmlToMarkdown(editor.getHTML()))
      }
    },
    []
  )

  if (!editor) return <div className="h-40" />

  return (
    <div>
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}
