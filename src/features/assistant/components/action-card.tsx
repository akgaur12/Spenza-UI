import { format, parseISO } from 'date-fns'
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  Check,
  CircleAlert,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Repeat,
  Tag,
  X,
  Zap,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { useCancelActionMutation, useConfirmActionMutation } from '@/features/assistant/hooks/use-action-mutations'
import type {
  ActionCategoryValues,
  ActionExpenseValues,
  ActionRecurringValues,
  ActionState,
} from '@/features/assistant/types/chat.types'
import { frequencyLabel, frequencySuffix, generationModeLabel } from '@/features/recurring-expenses/utils/labels'
import { cn } from '@/lib/utils'
import { formatCurrency, formatExpenseDate } from '@/lib/format'

interface ActionCardProps {
  action: ActionState
  chatId: string
}

/** Review card for an expense the assistant proposed — nothing is saved until the user confirms. */
export function ActionCard({ action, chatId }: ActionCardProps) {
  const confirmMutation = useConfirmActionMutation(chatId)
  const cancelMutation = useCancelActionMutation(chatId)
  // Optimistic local status so the card flips instantly instead of waiting for the messages refetch.
  const [localStatus, setLocalStatus] = useState<ActionState['status'] | null>(null)

  const isUpdate =
    action.action_type === 'update_expense' ||
    action.action_type === 'update_recurring_expense' ||
    action.action_type === 'update_category'
  const isRecurring =
    action.action_type === 'create_recurring_expense' || action.action_type === 'update_recurring_expense'
  const isCategory = action.action_type === 'create_category' || action.action_type === 'update_category'
  const previousValues = isUpdate ? action.previous : null
  const view = isCategory
    ? buildCategoryView(action.summary as ActionCategoryValues, previousValues as ActionCategoryValues | null)
    : isRecurring
      ? buildRecurringView(action.summary as ActionRecurringValues, previousValues as ActionRecurringValues | null)
      : buildExpenseView(action.summary as ActionExpenseValues, previousValues as ActionExpenseValues | null)
  const noun = isCategory ? 'category' : isRecurring ? 'recurring expense' : 'expense'
  const status = localStatus ?? action.status
  const isPending = status === 'pending'
  const isBusy = confirmMutation.isPending || cancelMutation.isPending
  const isInactive = status === 'cancelled' || status === 'expired' || status === 'failed'

  function handleConfirm() {
    confirmMutation.mutate(action.action_id, {
      onSuccess: (result) => setLocalStatus(result.action.status),
      onError: () => setLocalStatus(null),
    })
  }

  function handleCancel() {
    cancelMutation.mutate(action.action_id, {
      onSuccess: (result) => setLocalStatus(result.action.status),
    })
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border bg-card shadow-sm transition-colors',
        status === 'confirmed' ? 'border-primary/40' : 'border-border',
        isInactive && 'opacity-70',
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-3.5 py-2">
        <p className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <span className="flex size-5 items-center justify-center rounded-md bg-primary/10 text-primary">
            {isUpdate ? (
              <Pencil className="size-3" />
            ) : isCategory ? (
              <Tag className="size-3" />
            ) : isRecurring ? (
              <Repeat className="size-3" />
            ) : (
              <Plus className="size-3" />
            )}
          </span>
          {isUpdate ? 'Edit' : 'New'} {noun}
        </p>
        <StatusPill status={status} />
      </div>

      <div className="space-y-3 px-3.5 py-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {view.leading && (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-lg">
                {view.leading}
              </span>
            )}
            <div className="min-w-0 space-y-0.5">
              {view.previousDescription && (
                <p className="truncate text-xs text-muted-foreground line-through">{view.previousDescription}</p>
              )}
              <p className="truncate text-sm font-medium text-foreground">{view.description}</p>
            </div>
          </div>
          {view.amount !== undefined && (
            <div className="shrink-0 text-right">
              {view.previousAmount && (
                <p className="text-xs text-muted-foreground line-through">{formatCurrency(view.previousAmount)}</p>
              )}
              <p className="text-xl leading-tight font-semibold tabular-nums text-foreground">
                {formatCurrency(view.amount)}
                {view.amountSuffix && (
                  <span className="ml-1 text-xs font-normal text-muted-foreground">{view.amountSuffix}</span>
                )}
              </p>
            </div>
          )}
        </div>

        {(view.chips.length > 0 || isPending) && (
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {view.chips.map((chip) => (
                <Chip key={chip.key} icon={chip.icon} label={chip.label} previous={chip.previous} />
              ))}
            </div>

            {isPending && (
              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={isBusy}
                  className="h-7 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={isBusy}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {confirmMutation.isPending ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Check className="size-3" />
                  )}
                  {isUpdate ? 'Save' : 'Add'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

interface ChipView {
  key: string
  icon: ReactNode
  label: string
  previous?: string
}

interface CardView {
  description: string
  previousDescription?: string
  amount?: string
  previousAmount?: string
  amountSuffix?: string
  /** Emoji or icon shown in a round badge before the title (categories). */
  leading?: ReactNode
  chips: ChipView[]
}

const CHIP_ICON = 'size-3'

function changed<T extends object>(previous: T | null, key: keyof T, next: T): boolean {
  return previous !== null && previous[key] !== next[key]
}

function formatDay(isoDate: string): string {
  return format(parseISO(isoDate), 'd MMM yyyy')
}

function buildExpenseView(summary: ActionExpenseValues, previous: ActionExpenseValues | null): CardView {
  return {
    description: summary.description,
    previousDescription: changed(previous, 'description', summary) ? previous?.description : undefined,
    amount: summary.amount,
    previousAmount: changed(previous, 'amount', summary) ? previous?.amount : undefined,
    chips: [
      {
        key: 'category',
        icon: <Tag className={CHIP_ICON} />,
        label: summary.category,
        previous: changed(previous, 'category', summary) ? previous?.category : undefined,
      },
      {
        key: 'date',
        icon: <CalendarDays className={CHIP_ICON} />,
        label: formatExpenseDate(summary.spent_at),
        previous: changed(previous, 'spent_at', summary) && previous ? formatExpenseDate(previous.spent_at) : undefined,
      },
    ],
  }
}

function buildCategoryView(summary: ActionCategoryValues, previous: ActionCategoryValues | null): CardView {
  const iconChanged = previous !== null && previous.icon !== summary.icon
  const chips: ChipView[] = []
  if (iconChanged) {
    chips.push({
      key: 'icon',
      icon: <Tag className={CHIP_ICON} />,
      label: summary.icon ?? 'No icon',
      previous: previous?.icon ?? 'No icon',
    })
  }

  return {
    description: summary.name,
    previousDescription: changed(previous, 'name', summary) ? previous?.name : undefined,
    leading: summary.icon ?? <Tag className="size-4 text-muted-foreground" />,
    chips,
  }
}

function buildRecurringView(summary: ActionRecurringValues, previous: ActionRecurringValues | null): CardView {
  const chips: ChipView[] = [
    {
      key: 'category',
      icon: <Tag className={CHIP_ICON} />,
      label: summary.category,
      previous: changed(previous, 'category', summary) ? previous?.category : undefined,
    },
    {
      key: 'frequency',
      icon: <Repeat className={CHIP_ICON} />,
      label: frequencyLabel(summary.frequency),
      previous: changed(previous, 'frequency', summary) && previous ? frequencyLabel(previous.frequency) : undefined,
    },
    {
      key: 'mode',
      icon: summary.generation_mode === 'auto' ? <Zap className={CHIP_ICON} /> : <BellRing className={CHIP_ICON} />,
      label: generationModeLabel(summary.generation_mode),
      previous:
        changed(previous, 'generation_mode', summary) && previous
          ? generationModeLabel(previous.generation_mode)
          : undefined,
    },
    {
      key: 'start',
      icon: <CalendarDays className={CHIP_ICON} />,
      label: `Starts ${formatDay(summary.start_date)}`,
      previous: changed(previous, 'start_date', summary) && previous ? formatDay(previous.start_date) : undefined,
    },
  ]
  if (summary.end_date || previous?.end_date) {
    chips.push({
      key: 'end',
      icon: <CalendarDays className={CHIP_ICON} />,
      label: summary.end_date ? `Ends ${formatDay(summary.end_date)}` : 'No end date',
      previous: changed(previous, 'end_date', summary)
        ? previous?.end_date
          ? formatDay(previous.end_date)
          : 'No end date'
        : undefined,
    })
  }

  return {
    description: summary.description,
    previousDescription: changed(previous, 'description', summary) ? previous?.description : undefined,
    amount: summary.amount,
    previousAmount: changed(previous, 'amount', summary) ? previous?.amount : undefined,
    amountSuffix: frequencySuffix(summary.frequency),
    chips,
  }
}

function Chip({ icon, label, previous }: { icon: ReactNode; label: string; previous?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-foreground">
      <span className="text-muted-foreground">{icon}</span>
      {previous && (
        <>
          <span className="text-muted-foreground line-through">{previous}</span>
          <ArrowRight className="size-3 text-muted-foreground" />
        </>
      )}
      {label}
    </span>
  )
}

function StatusPill({ status }: { status: ActionState['status'] }) {
  const base = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium'
  switch (status) {
    case 'pending':
      return (
        <span className={cn(base, 'bg-amber-500/10 text-amber-600 dark:text-amber-400')}>Awaiting confirmation</span>
      )
    case 'confirmed':
      return (
        <span className={cn(base, 'bg-primary/10 text-primary')}>
          <Check className="size-3" /> Saved
        </span>
      )
    case 'cancelled':
      return (
        <span className={cn(base, 'bg-muted text-muted-foreground')}>
          <X className="size-3" /> Discarded
        </span>
      )
    case 'expired':
      return (
        <span className={cn(base, 'bg-muted text-muted-foreground')}>
          <Clock className="size-3" /> Expired
        </span>
      )
    case 'failed':
      return (
        <span className={cn(base, 'bg-destructive/10 text-destructive')}>
          <CircleAlert className="size-3" /> Failed
        </span>
      )
  }
}
