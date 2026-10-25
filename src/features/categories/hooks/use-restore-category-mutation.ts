import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { analyticsKeys } from '@/features/analytics/hooks/query-keys'
import { restoreCategory } from '@/features/categories/api/categories.api'
import { dashboardKeys } from '@/features/dashboard/hooks/query-keys'
import { getErrorMessage } from '@/lib/errors'
import { categoriesKeys } from './query-keys'

export function useRestoreCategoryMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (categoryId: string) => restoreCategory(categoryId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: categoriesKeys.all })
      queryClient.invalidateQueries({ queryKey: analyticsKeys.all })
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all })
      toast.success('Category restored')
    },
    onError: (error) => {
      // A 409 means the name is taken now — the backend message already says to rename first.
      toast.error('Could not restore category', { description: getErrorMessage(error) })
    },
  })
}
