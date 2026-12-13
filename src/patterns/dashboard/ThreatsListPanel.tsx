import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { withFlags } from '@/lib/url'
import { ArrowDown01Icon, FileExportIcon, GridViewIcon, SparklesIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { SidePanel } from '@/components/layout/SidePanel'
import { DropListGroupLabel, DropListItem, DropListPanel } from '@/components/ui/DropList'
import { Icon } from '@/components/ui/Icon'
import { Popover } from '@/components/ui/Popover'
import { SeverityBadge } from '@/components/ui/SeverityBadge'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import type { ThreatRow } from '@/mocks/data/dashboard'
import { dateRanges, type DateRange } from '@/mocks/data/home'
import type { Severity } from '@/mocks/types'
import { DateRangeFilter } from '@/patterns/home/DateRangeFilter'

const allColumns: (Column<ThreatRow> & { required?: boolean })[] = [
  {
    key: 'id',
    header: 'Threat ID',
    width: '110px',
    required: true,
    cell: (r) => <span className="text-link">{r.id}</span>,
    searchValue: (r) => r.id,
  },
  {
    key: 'title',
    header: 'Threat title',
    required: true,
    cell: (r) => (
      <span className="flex min-w-0 items-center gap-2 text-fg">
        {r.ai && (
          <span title="Triaged by Cognna AI" className="shrink-0 text-fg">
            <Icon icon={SparklesIcon} size={16} />
            <span className="sr-only">Triaged by Cognna AI</span>
          </span>
        )}
        <span className="max-w-[220px] truncate">{r.title}</span>
      </span>
    ),
    searchValue: (r) => `${r.title} ${r.host}`,
  },
  { key: 'detected', header: 'Detected', width: '170px', cell: (r) => <span className="whitespace-pre">{r.detected}</span> },
  { key: 'severity', header: 'Severity', width: '120px', cell: (r) => <SeverityBadge level={r.severity} /> },
]

/**
 * Figma: Observed threats › severity click → "Side panel" Threats list (227:18258).
 * Title "Threats list", subtitle "<n> <level> threats · <range>", Table Block with search by
 * ID, title or host, Export, Columns and Date, 8 rows per page. Loading / empty / error from the table.
 */
export function ThreatsListPanel({ severity, range: initialRange, onClose }: { severity: Severity; range: DateRange; onClose: () => void }) {
  const toast = useToast()
  const navigate = useNavigate()
  const [range, setRange] = useState(initialRange)
  const [hidden, setHidden] = useState<string[]>([])
  const fetch = useCallback(() => api.getThreats(severity), [severity])
  const q = useMockQuery(fetch)
  const columns = useMemo(() => allColumns.filter((c) => !hidden.includes(c.key)), [hidden])
  const rangeLabel = dateRanges.find((r) => r.id === range)!.label
  const count = q.data?.length

  return (
    <SidePanel
      title="Threats list"
      subtitle={
        q.status === 'loading' ? (
          <span className="skeleton inline-block h-4 w-56 align-middle" />
        ) : (
          `${count ?? 0} ${severity} threats · ${rangeLabel}`
        )
      }
      onClose={onClose}
    >
      <TableBlock
        columns={columns}
        rows={q.data}
        rowKey={(r) => r.id}
        status={q.status}
        onRetry={q.refetch}
        pageSize={8}
        searchPlaceholder="Search threats by ID, title or host"
        onRowClick={(r) => navigate(withFlags(`/detect/threats/${r.id}`))}
        toolbar={
          <>
            <Popover
              align="end"
              trigger={({ open, toggle }) => (
                <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle} disabled={!count} className="flex h-10 items-center gap-2 rounded-md px-3 text-xs font-medium hover:bg-control-hover disabled:opacity-50">
                  <Icon icon={FileExportIcon} size={20} />
                  Export
                  <Icon icon={ArrowDown01Icon} size={16} />
                </button>
              )}
            >
              {({ close }) => (
                <DropListPanel width={180} label="Export" className="animate-pop origin-top-right">
                  {['CSV', 'PDF'].map((f) => (
                    <DropListItem
                      key={f}
                      label={`Export as ${f}`}
                      onSelect={() => {
                        close()
                        toast({ tone: 'success', title: `${f} exported`, body: `${count} ${severity} threats are in your downloads.` })
                      }}
                    />
                  ))}
                </DropListPanel>
              )}
            </Popover>
            <Popover
              align="end"
              trigger={({ open, toggle }) => (
                <button type="button" aria-label="Columns" aria-haspopup="menu" aria-expanded={open} onClick={toggle} className="flex h-10 items-center gap-1 rounded-md px-2 hover:bg-control-hover">
                  <Icon icon={GridViewIcon} size={20} />
                  <Icon icon={ArrowDown01Icon} size={16} />
                </button>
              )}
            >
              {() => (
                <DropListPanel width={200} label="Columns" className="animate-pop origin-top-right">
                  <DropListGroupLabel>Show columns</DropListGroupLabel>
                  {allColumns.map((c) => (
                    <DropListItem
                      key={c.key}
                      label={c.label ?? String(c.header)}
                      selection="checkbox"
                      checked={!hidden.includes(c.key)}
                      disabled={c.required}
                      onSelect={() => setHidden((h) => (h.includes(c.key) ? h.filter((x) => x !== c.key) : [...h, c.key]))}
                    />
                  ))}
                </DropListPanel>
              )}
            </Popover>
            <DateRangeFilter value={range} onChange={setRange} />
          </>
        }
      />
    </SidePanel>
  )
}
