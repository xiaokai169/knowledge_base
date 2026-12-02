import type { ReactNode } from 'react'
import type { Editor } from '@tiptap/react'
import {
  Undo2,
  Redo2,
  Heading2,
  Heading3,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Quote,
  Code,
  SquareCode,
  Link2,
  Minus
} from 'lucide-react'
import { cn } from '../lib/utils'

interface ToolButtonProps {
  active?: boolean
  title: string
  onClick: () => void
  children: ReactNode
  disabled?: boolean
}

function ToolButton({ active, title, onClick, children, disabled }: ToolButtonProps): JSX.Element {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'flex h-7 w-7 items-center justify-center rounded-md transition',
        active
          ? 'bg-accent-100 text-accent-700 dark:bg-accent-500/20 dark:text-accent-200'
          : 'text-ink-500 hover:bg-ink-100 hover:text-ink-700 dark:text-ink-400 dark:hover:bg-white/10 dark:hover:text-ink-100',
        disabled && 'cursor-not-allowed opacity-40'
      )}
    >
      {children}
    </button>
  )
}

function Divider(): JSX.Element {
  return <span className="mx-1 h-4 w-px bg-ink-200 dark:bg-white/10" />
}

export default function EditorToolbar({ editor }: { editor: Editor }): JSX.Element {
  const setLink = (): void => {
    const previous = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('输入链接地址', previous ?? 'https://')
    if (url === null) return
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }

  return (
    <div className="sticky top-0 z-10 -mx-1 mb-2 flex flex-wrap items-center gap-0.5 rounded-lg border border-ink-200/70 bg-white/80 px-1.5 py-1 backdrop-blur dark:border-white/5 dark:bg-[#242420]/80">
      <ToolButton
        title="撤销"
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
      >
        <Undo2 size={14} />
      </ToolButton>
      <ToolButton
        title="重做"
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
      >
        <Redo2 size={14} />
      </ToolButton>
      <Divider />
      <ToolButton
        title="二级标题"
        active={editor.isActive('heading', { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <Heading2 size={15} />
      </ToolButton>
      <ToolButton
        title="三级标题"
        active={editor.isActive('heading', { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        <Heading3 size={15} />
      </ToolButton>
      <Divider />
      <ToolButton
        title="加粗"
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold size={14} />
      </ToolButton>
      <ToolButton
        title="斜体"
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic size={14} />
      </ToolButton>
      <ToolButton
        title="下划线"
        active={editor.isActive('underline')}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <UnderlineIcon size={14} />
      </ToolButton>
      <ToolButton
        title="行内代码"
        active={editor.isActive('code')}
        onClick={() => editor.chain().focus().toggleCode().run()}
      >
        <Code size={14} />
      </ToolButton>
      <Divider />
      <ToolButton
        title="无序列表"
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List size={15} />
      </ToolButton>
      <ToolButton
        title="有序列表"
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered size={15} />
      </ToolButton>
      <ToolButton
        title="引用"
        active={editor.isActive('blockquote')}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      >
        <Quote size={14} />
      </ToolButton>
      <ToolButton
        title="代码块"
        active={editor.isActive('codeBlock')}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
      >
        <SquareCode size={14} />
      </ToolButton>
      <Divider />
      <ToolButton title="链接" active={editor.isActive('link')} onClick={setLink}>
        <Link2 size={14} />
      </ToolButton>
      <ToolButton
        title="分割线"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
      >
        <Minus size={15} />
      </ToolButton>
    </div>
  )
}
