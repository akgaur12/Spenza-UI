import { ArrowRight, Square } from 'lucide-react'
import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

const MAX_TEXTAREA_HEIGHT_PX = 160

interface ChatComposerProps {
  onSend: (message: string) => void
  onStop: () => void
  isStreaming: boolean
  disabled?: boolean
  autoFocus?: boolean
}

export function ChatComposer({ onSend, onStop, isStreaming, disabled, autoFocus }: ChatComposerProps) {
  const [value, setValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function resize(element: HTMLTextAreaElement) {
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`
  }

  function handleSend() {
    const trimmed = value.trim()
    if (!trimmed || isStreaming || disabled) return
    onSend(trimmed)
    setValue('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  const canSend = value.trim().length > 0 && !isStreaming && !disabled

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2 pl-4 shadow-sm transition-colors focus-within:border-primary/50">
      <Textarea
        ref={textareaRef}
        value={value}
        autoFocus={autoFocus}
        disabled={disabled}
        rows={1}
        placeholder="How can I help you today?"
        aria-label="Ask Spenza anything"
        className="min-h-0 resize-none border-0 bg-transparent px-1.5 py-2.5 leading-6 text-base shadow-none placeholder:text-muted-foreground focus-visible:ring-0 dark:bg-transparent"
        onChange={(event) => {
          setValue(event.target.value)
          resize(event.target)
        }}
        onKeyDown={handleKeyDown}
      />
      {isStreaming ? (
        <Button type="button" size="icon" className="size-11 shrink-0" variant="secondary" aria-label="Stop generating" onClick={onStop}>
          <Square className="size-3.5 fill-current" />
        </Button>
      ) : (
        <Button
          type="button"
          size="icon"
          aria-label="Send message"
          disabled={!canSend}
          onClick={handleSend}
          className="size-11 shrink-0 rounded-lg disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
        >
          <ArrowRight className="size-4" />
        </Button>
      )}
    </div>
  )
}
