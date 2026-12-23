import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Check } from 'lucide-react'

import { useMediaQuery } from '@/hooks/use-media-query'

type View = 'table' | 'bar' | 'line' | 'pie'

interface HastNode {
  type: string
  tagName?: string
  value?: string
  children?: HastNode[]
}

const tooltipProps = {
  cursor: { fill: 'var(--muted-foreground)', fillOpacity: 0.18 },
  contentStyle: {
    background: 'var(--popover)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    boxShadow: '0 4px 12px rgb(0 0 0 / 0.12)',
    fontSize: 12,
    padding: '8px 10px',
  },
  labelStyle: {
    color: 'var(--popover-foreground)',
    fontWeight: 600,
    marginBottom: 4,
  },
  itemStyle: { color: 'var(--popover-foreground)', padding: 0 },
  formatter: (value: unknown) => (typeof value === 'number' ? value.toLocaleString() : String(value)),
}
const legendProps = {
  iconType: 'circle' as const,
  iconSize: 8,
  wrapperStyle: { fontSize: 12, color: 'var(--muted-foreground)' },
}
const compactNumber = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 })
const axisTick = { fontSize: 11, fill: 'var(--muted-foreground)' }

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

const textOf = (n: HastNode): string => (n.type === 'text' ? (n.value ?? '') : (n.children ?? []).map(textOf).join(''))
const findAll = (n: HastNode, tag: string): HastNode[] => (n.children ?? []).flatMap((c) => (c.tagName === tag ? [c] : findAll(c, tag)))

/** Parses a number from cells like "1,234", "$12.5", "45%", "(3)". Returns null if the cell isn't numeric. */
function toNumber(raw: string): number | null {
  const s = raw.trim()
  if (!s) return null
  const neg = /^\(.*\)$/.test(s) || /^[-−]/.test(s)
  const cleaned = s.replace(/[^0-9.]/g, '')
  if (!cleaned || !/^[^\d]{0,3}[-−(]?[^\d]{0,3}[\d,]+(\.\d+)?\s*[%A-Za-z]{0,4}\)?$/.test(s)) return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? (neg ? -n : n) : null
}

const MON =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
// Month alone ("Jan"), month + year ("Jan 2026"), or day + month ("8 Dec" / "Dec 8"); a month range like "Oct–Dec" also counts.
const TIME_PATTERNS = [
  new RegExp(`^${MON}\\.?(?:[\\s,'-]+(?:\\d{4}|\\d{2}))?$`, 'i'),
  new RegExp(`^${MON}\\.?\\s*[–-]\\s*${MON}\\.?(?:\\s+\\d{4})?$`, 'i'),
  new RegExp(`^\\d{1,2}(?:st|nd|rd|th)?\\s+${MON}\\.?(?:,?\\s+\\d{4})?$`, 'i'),
  new RegExp(`^${MON}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?$`, 'i'),
  /^\d{4}-\d{2}(-\d{2})?([T\s].*)?$/,
  /^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/,
  /^Q[1-4]\s*\d{0,4}$/i,
]

/** True when a label reads as a point in time, not merely a word that starts like a month. */
function looksLikeTime(label: string): boolean {
  const s = label.trim()
  return TIME_PATTERNS.some((re) => re.test(s))
}

interface MessageTableProps {
  node?: HastNode
  children: ReactNode
}

export function MessageTable({ node, children }: MessageTableProps) {
  const isMobile = useMediaQuery('(max-width: 639px)')
  const [view, setView] = useState<View>('table')
  const [copied, setCopied] = useState(false)
  const [hiddenSlices, setHiddenSlices] = useState<string[]>([])
  const [hidden, setHidden] = useState<string[]>([])

  const { headers, rows, numericCols } = useMemo(() => {
    const empty = {
      headers: [] as string[],
      rows: [] as string[][],
      numericCols: [] as number[],
    }
    if (!node) return empty
    const headRow = findAll(node, 'thead').flatMap((t) => findAll(t, 'tr'))[0]
    const bodyRows = findAll(node, 'tbody').flatMap((t) => findAll(t, 'tr'))
    const headers = headRow ? (headRow.children ?? []).filter((c) => c.tagName).map((c) => textOf(c).trim()) : []
    const rows = bodyRows.map((r) => (r.children ?? []).filter((c) => c.tagName).map((c) => textOf(c).trim()))
    const numericCols = headers.map((_, i) => i).filter((i) => i > 0 && rows.length > 0 && rows.every((r) => toNumber(r[i] ?? '') !== null))
    return { headers, rows, numericCols }
  }, [node])

  const chartable = numericCols.length > 0 && rows.length > 1
  const data = useMemo(
    () => rows.map((r) => Object.fromEntries([['label', r[0] ?? ''], ...numericCols.map((i) => [headers[i], toNumber(r[i]) ?? 0])])),
    [rows, headers, numericCols],
  )

  // On narrow screens: angle the month labels so none collide, shorten Y ticks (100K), and reclaim the left gutter.
  // Daily data (31 labels like "Jan 1"…"Jan 31") can't all fit: let recharts thin the ticks, and when every label shares the same
  // month show just the day number. The tooltip still shows the full label.
  const manyRows = rows.length > 12
  const monthDay = rows.map((r) => /^([A-Za-z]{3,9})\.?\s+(\d{1,2})$/.exec((r[0] ?? '').trim()))
  const sameMonth = manyRows && monthDay.every((m) => m && m[1].toLowerCase() === monthDay[0]?.[1].toLowerCase())
  const xAxisProps = {
    dataKey: 'label',
    tick: axisTick,
    tickLine: false,
    axisLine: { stroke: 'var(--border)' },
    interval: manyRows ? ('equidistantPreserveStart' as const) : 0,
    minTickGap: isMobile ? 12 : 16,
    ...(sameMonth ? { tickFormatter: (v: string) => /(\d{1,2})$/.exec(v)?.[1] ?? v } : {}),
    ...(isMobile && !sameMonth ? { angle: -45, textAnchor: 'end' as const, height: 44 } : {}),
  }
  const yAxisProps = {
    tick: axisTick,
    tickLine: false,
    axisLine: false,
    width: isMobile ? 34 : 48,
    tickFormatter: (v: number) => compactNumber.format(v),
  }
  const chartMargin = isMobile ? { top: 8, right: 8, left: 0, bottom: 0 } : { top: 8, right: 16, left: 0, bottom: 0 }

  const toggleSeries = (key: string) =>
    setHidden((h) => {
      if (h.includes(key)) return h.filter((k) => k !== key)
      // keep at least one series visible
      return h.length >= numericCols.length - 1 ? h : [...h, key]
    })

  // Hidden slices keep their legend entry (and colour slot) but get a zero value so they vanish from the pie.
  const pieData = data
    .map((d) => ({
      label: String(d.label),
      value: Number(d[headers[numericCols[0]]]),
    }))
    .map((d) => ({
      ...d,
      value: d.value > 0 && !hiddenSlices.includes(d.label) ? d.value : 0,
    }))

  const toggleSlice = (label: string) =>
    setHiddenSlices((h) => (h.includes(label) ? h.filter((k) => k !== label) : h.length >= data.length - 1 ? h : [...h, label]))

  const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  const csv = () => [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(csv())
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard unavailable */
    }
  }

  const isTimeSeries = chartable && rows.length > 1 && rows.every((r) => looksLikeTime(r[0] ?? ''))
  const tabs: View[] = chartable ? ['table', 'bar', ...(isTimeSeries ? (['line'] as const) : []), 'pie'] : ['table']
  const btn = 'rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted'

  return (
    <div className="my-2 overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <span className="text-xs text-muted-foreground">
          {rows.length} rows · {headers.length} columns
        </span>
        <div className="flex items-center gap-2">
          {tabs.length > 1 && (
            <div className="flex rounded-md border border-border p-0.5">
              {tabs.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setView(t)}
                  className={`rounded px-2.5 py-0.5 text-xs font-medium capitalize ${view === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={copy} className={btn}>
            {copied ? <Check className="inline size-3" /> : 'Copy'}
          </button>
        </div>
      </div>

      {view === 'table' && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm [&_tbody_tr:nth-child(even)]:bg-muted/40">{children}</table>
        </div>
      )}

      {view === 'bar' && chartable && (
        <div className="h-64 px-1 py-3 sm:px-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={chartMargin} barCategoryGap={isMobile ? '15%' : '20%'}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis {...xAxisProps} />
              <YAxis {...yAxisProps} />
              <Tooltip {...tooltipProps} />
              {numericCols.length > 1 && (
                <Legend
                  {...legendProps}
                  wrapperStyle={{
                    ...legendProps.wrapperStyle,
                    cursor: 'pointer',
                  }}
                  onClick={(e) => toggleSeries(String(e.dataKey))}
                  formatter={(value: string) => (
                    <span className={hidden.includes(value) ? 'line-through opacity-40' : 'hover:text-foreground'}>{value}</span>
                  )}
                />
              )}
              {numericCols.map((i, k) => (
                <Bar
                  key={headers[i]}
                  dataKey={headers[i]}
                  hide={hidden.includes(headers[i])}
                  fill={COLORS[k % COLORS.length]}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {view === 'line' && chartable && (
        <div className="h-64 px-1 py-3 sm:px-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={chartMargin}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis {...xAxisProps} />
              <YAxis {...yAxisProps} />
              <Tooltip {...tooltipProps} cursor={{ stroke: 'var(--muted-foreground)', strokeOpacity: 0.4 }} />
              {numericCols.length > 1 && (
                <Legend
                  {...legendProps}
                  wrapperStyle={{
                    ...legendProps.wrapperStyle,
                    cursor: 'pointer',
                  }}
                  onClick={(e) => toggleSeries(String(e.dataKey))}
                  formatter={(value: string) => (
                    <span className={hidden.includes(value) ? 'line-through opacity-40' : 'hover:text-foreground'}>{value}</span>
                  )}
                />
              )}
              {numericCols.map((i, k) => (
                <Line
                  key={headers[i]}
                  type="monotone"
                  dataKey={headers[i]}
                  hide={hidden.includes(headers[i])}
                  stroke={COLORS[k % COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {view === 'pie' && chartable && (
        <div className="h-64 px-1 py-3 sm:px-3">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="label" innerRadius="45%" outerRadius="80%">
                {pieData.map((d, i) => (
                  <Cell key={d.label} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip {...tooltipProps} />
              <Legend
                {...legendProps}
                wrapperStyle={{
                  ...legendProps.wrapperStyle,
                  cursor: 'pointer',
                }}
                onClick={(e) => toggleSlice(String(e.value))}
                formatter={(value: string) => (
                  <span className={hiddenSlices.includes(value) ? 'line-through opacity-40' : 'hover:text-foreground'}>{value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
          {numericCols.length > 1 && <p className="text-center text-xs text-muted-foreground">Showing “{headers[numericCols[0]]}”</p>}
        </div>
      )}
    </div>
  )
}
