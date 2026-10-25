import { ArchiveRestore, Loader2, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CategoryBadge } from '@/features/categories/components/category-badge'
import { CategoryIcon } from '@/features/categories/components/category-icon'
import { CategoryStats } from '@/features/categories/components/category-stats'
import type { CategoryWithStats } from '@/features/categories/types'

interface CategoryCardProps {
  category: CategoryWithStats
  onEdit: (category: CategoryWithStats) => void
  onDelete: (category: CategoryWithStats) => void
  /** Required for archived categories, which show a Restore action instead of Edit/Delete. */
  onRestore?: (category: CategoryWithStats) => void
  isRestoring?: boolean
}

export function CategoryCard({ category, onEdit, onDelete, onRestore, isRestoring }: CategoryCardProps) {
  const isArchived = !category.is_active

  return (
    <Card
      className={`py-4 transition-colors hover:bg-accent/40 sm:py-6 ${isArchived ? 'border-dashed bg-muted/30' : ''}`}
    >
      <CardContent className="space-y-2 sm:space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <CategoryIcon
              icon={category.icon}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-base sm:size-10 sm:text-lg"
            />
            <div className="min-w-0">
              <p className="truncate font-medium">{category.name}</p>
              {isArchived ? <Badge variant="outline">Archived</Badge> : <CategoryBadge isSystem={category.is_system} />}
            </div>
          </div>

          {isArchived && onRestore && (
            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Rename ${category.name}`}
                title="Rename"
                onClick={() => onEdit(category)}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button variant="outline" size="sm" disabled={isRestoring} onClick={() => onRestore(category)}>
                {isRestoring ? <Loader2 className="animate-spin" /> : <ArchiveRestore />}
                Restore
              </Button>
            </div>
          )}

          {!category.is_system && !isArchived && (
            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${category.name}`}
                onClick={() => onEdit(category)}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${category.name}`}
                onClick={() => onDelete(category)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          )}
        </div>

        <CategoryStats expenseCount={category.expense_count} total={category.total} />
      </CardContent>
    </Card>
  )
}
