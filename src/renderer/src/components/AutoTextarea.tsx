import { useEffect, useRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '../lib/utils'

type Props = TextareaHTMLAttributes<HTMLTextAreaElement>

export default function AutoTextarea({ className, value, ...rest }: Props): JSX.Element {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  return (
    <textarea
      ref={ref}
      value={value}
      rows={1}
      className={cn('w-full resize-none bg-transparent', className)}
      {...rest}
    />
  )
}
