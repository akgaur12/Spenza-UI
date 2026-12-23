import { Smile, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useCategories } from '@/features/categories/hooks/use-categories'
import { CategoryIcon } from '@/features/categories/components/category-icon'

const EMOJI_GROUPS: { label: string; emojis: string[] }[] = [
  { label: 'Food & drink', emojis: ['🍽️', '🍕', '🍔', '🍜', '🍣', '🥗', '☕', '🍺', '🍷', '🛒', '🥦', '🍰'] },
  { label: 'Transport', emojis: ['🚗', '🚌', '🚆', '✈️', '⛽', '🚕', '🏍️', '🚲', '🅿️', '🛳️'] },
  { label: 'Home & bills', emojis: ['🏠', '💡', '🚰', '📶', '📱', '🔧', '🛋️', '🧹', '🔥', '🏢'] },
  { label: 'Shopping', emojis: ['🛍️', '👕', '👟', '💄', '🎁', '💍', '📦', '🧴', '🕶️', '👜'] },
  { label: 'Health & fitness', emojis: ['💊', '🏥', '🦷', '🏋️', '🧘', '🏃', '⚽', '🩺', '💆', '🧠'] },
  { label: 'Fun & learning', emojis: ['🎬', '🎮', '🎵', '🎧', '📚', '🎓', '🎨', '🎟️', '🏖️', '🎉'] },
  { label: 'Money & work', emojis: ['💰', '💳', '🏦', '📈', '🧾', '💼', '💻', '🪙', '📊', '🤝'] },
  { label: 'Family & pets', emojis: ['🐶', '🐱', '👶', '🧸', '👨‍👩‍👧', '🌱', '🎂', '❤️', '🙏', '⭐'] },
]

/** Compare emojis ignoring the invisible variation selector ("☕" and "☕️" are the same icon). */
const normalize = (icon: string) => icon.replace(/\uFE0F/g, '')

/** Keeps only the first emoji / grapheme, so a pasted word or several emojis can't overflow the badge. */
function firstGrapheme(input: string): string {
  const value = input.trim()
  if (!value) return ''
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  return [...segmenter.segment(value)][0]?.segment ?? ''
}

interface CategoryEmojiPickerProps {
  value: string | null | undefined
  onChange: (icon: string | null) => void
}

export function CategoryEmojiPicker({ value, onChange }: CategoryEmojiPickerProps) {
  const [open, setOpen] = useState(false)
  const [taken, setTaken] = useState(false)
  const { data } = useCategories()

  // Default (system) categories own their icons — users can't reuse them on their own categories.
  const reserved = useMemo(
    () => new Set((data?.items ?? []).filter((c) => c.is_system && c.icon).map((c) => normalize(c.icon as string))),
    [data],
  )
  const groups = useMemo(
    () =>
      EMOJI_GROUPS.map((g) => ({ ...g, emojis: g.emojis.filter((e) => !reserved.has(normalize(e))) })).filter((g) => g.emojis.length > 0),
    [reserved],
  )

  function select(icon: string | null) {
    setTaken(false)
    onChange(icon)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="icon-lg" aria-label="Choose category icon" className="shrink-0 text-xl">
          {value ? <CategoryIcon icon={value} className="text-xl" /> : <Smile className="size-5 text-muted-foreground" />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" portal={false} className="w-72 p-3">
        <div className="mb-3 flex items-center gap-2">
          <Input
            placeholder="Type or paste an emoji"
            aria-label="Custom emoji"
            className="h-9"
            onChange={(event) => {
              const emoji = firstGrapheme(event.target.value)
              if (!emoji) return setTaken(false)
              if (reserved.has(normalize(emoji))) {
                setTaken(true)
                event.target.value = ''
                return
              }
              setTaken(false)
              select(emoji)
            }}
          />
          {value && (
            <Button type="button" variant="ghost" size="icon" aria-label="Remove icon" onClick={() => select(null)}>
              <X className="size-4" />
            </Button>
          )}
        </div>
        {taken && <p className="mb-2 -mt-1 text-xs text-destructive">That icon is used by a default category. Pick another.</p>}
        <div className="scrollbar-thin max-h-56 space-y-3 overflow-y-auto pr-1">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="mb-1 text-xs font-medium text-muted-foreground">{group.label}</p>
              <div className="grid grid-cols-8 gap-1">
                {group.emojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => select(emoji)}
                    className={`flex size-8 items-center justify-center rounded-md text-lg hover:bg-accent ${value === emoji ? 'bg-accent ring-1 ring-primary' : ''}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
