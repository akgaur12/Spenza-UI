import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { analyticsKeys } from '@/features/analytics/hooks/query-keys'
import { cancelAction, confirmAction } from '@/features/assistant/api/chatApi'
import { describeAssistantErrorCode } from '@/features/assistant/utils/error-messages'
import { recurringExpensesKeys } from '@/features/recurring-expenses/hooks/query-keys'
import { categoriesKeys } from '@/features/categories/hooks/query-keys'
import { dashboardKeys } from '@/features/dashboard/hooks/query-keys'
import { expensesKeys } from '@/features/expenses/hooks/query-keys'
import { getErrorMessage } from '@/lib/errors'
import { assistantKeys } from './query-keys'

function describeActionError(error: unknown): string {
  const code = (error as { response?: { data?: { error_code?: string } } })?.response?.data?.error_code
  return describeAssistantErrorCode(code) ?? getErrorMessage(error, 'Something went wrong. Please try again.')
}

/** Confirming is the only thing that writes an expense, so settle every view that shows expense totals. */
export function useConfirmActionMutation(chatId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (actionId: string) => confirmAction(actionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expensesKeys.all })
      queryClient.invalidateQueries({ queryKey: recurringExpensesKeys.all })
      queryClient.invalidateQueries({ queryKey: categoriesKeys.all })
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
      queryClient.invalidateQueries({ queryKey: analyticsKeys.all })
      queryClient.invalidateQueries({ queryKey: assistantKeys.messages(chatId) })
    },
    onError: (error) => {
      toast.error(describeActionError(error))
      queryClient.invalidateQueries({ queryKey: assistantKeys.messages(chatId) })
    },
  })
}

export function useCancelActionMutation(chatId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (actionId: string) => cancelAction(actionId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: assistantKeys.messages(chatId) }),
    onError: (error) => {
      toast.error(describeActionError(error))
      queryClient.invalidateQueries({ queryKey: assistantKeys.messages(chatId) })
    },
  })
}
