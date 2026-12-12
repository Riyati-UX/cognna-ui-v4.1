import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ViewIcon } from '@hugeicons/core-free-icons'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { withFlags } from '@/lib/url'
import { huntSeverityOrder, type HitDetection, type RuleType } from '@/mocks/investigate/huntResults'
import { AddToExistingCaseModal } from '@/patterns/cases/AddToExistingCaseModal'
import { HuntSeverityBadge, fmtDetection, huntSeverityLabel } from './huntMeta'
import { ColumnsMenu, ExportMenu, type ColumnDef } from './TableMenus'

const text = (v?: string, cls = '') => <span className={cn('block max-w-[180px] truncate whitespace-nowrap text-fg', cls)} title={v}>{v ?? '—'}</span>

/** Type-specific columns after the shared ones (Organization … Severity). */
const extraCols: Record<RuleType, { key: string; label: string; cell: (d: HitDetection) => ReactNode }[]> = {
  FILENAME: [
    { key: 'fileCreated', label: 'File created', cell: (d) => text(fmtDetection(d.fileCreated!)) },
    { key: 'fileMtime', label: 'File.Mtime', cell: (d) => text(d.fileMtime) },
    { key: 'fileAccessed', label: 'File Accessed', cell: (d) => text(d.fileAccessed) },
    { key: 'filePath', label: 'File Path', cell: (d) => text(d.filePath, 'max-w-[140px]') },
    { key: 'fileSize', label: 'File size', cell: (d) => text(d.fileSize) },
  ],
  DNS: [
    { key: 'domain', label: 'Domain', cell: (d) => text(d.domain) },
    { key: 'resolvedIp', label: 'Resolved IP', cell: (d) => text(d.resolvedIp, 'font-mono text-xs') },
    { key: 'process', label: 'Process', cell: (d) => text(d.process) },
  ],
  SIGMA: [
    { key: 'rule', label: 'Sigma rule', cell: (d) => text(d.rule, 'max-w-[240px]') },
    { key: 'process', label: 'Process', cell: (d) => text(d.process) },
  ],
  YARA: [
    { key: 'rule', label: 'YARA rule', cell: (d) => text(d.rule) },
    { key: 'filePath', label: 'File Path', cell: (d) => text(d.filePath) },
    { key: 'fileSize', label: 'File size', cell: (d) => text(d.fileSize) },
  ],
  HASH: [
    { key: 'sha256', label: 'SHA-256', cell: (d) => text(d.sha256, 'font-mono text-xs max-w-[200px]') },
    { key: 'filePath', label: 'File Path', cell: (d) => text(d.filePath) },
  ],
}

/**
 * Figma: "Pattern / Investigate / Hit detections table" — Hit Detections ( n ) per rule type tab
 * (FILENAME · DNS · SIGMA · YARA · HASH): select rows, Export [7], Columns; Organization, Created date,
 * Timestamp, Hostname (→ asset), Severity + the rule type's fields; View opens the detection panel.
 * Empty state = "No Results" (running / failed hunts).
 */
export function HitDetectionsTable({
  ruleType,
  rows,
  status,
  onRetry,
  onView,
  selectable = true,
}: {
  ruleType: RuleType
  rows?: HitDetection[]
  status: 'loading' | 'error' | 'success'
  onRetry: () => void
  onView: (d: HitDetection) => void
  selectable?: boolean
}) {
  const toast = useToast()
  const navigate = useNavigate()
  const [hidden, setHidden] = useState<string[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [addToCase, setAddToCase] = useState(false)
  const all = rows ?? []
  const allOn = all.length > 0 && all.every((d) => selected.includes(d.id))
  const canSelect = selectable && all.length > 0

  const defs: ColumnDef[] = [
    { key: 'org', label: 'Organization' },
    { key: 'created', label: 'Created date' },
    { key: 'timestamp', label: 'Timestamp' },
    { key: 'hostname', label: 'Hostname', locked: true },
    { key: 'severity', label: 'Severity' },
    ...extraCols[ruleType].map((c) => ({ key: c.key, label: c.label })),
  ]

  const columns = useMemo<Column<HitDetection>[]>(() => {
    const cols: Column<HitDetection>[] = [
      ...(canSelect
        ? [
            {
              key: 'select',
              label: 'Select all',
              width: '56px',
              header: (
                <button type="button" aria-label={allOn ? 'Clear selection' : 'Select all detections'} aria-pressed={allOn} onClick={() => setSelected(allOn ? [] : all.map((d) => d.id))} className="grid place-items-center">
                  <Checkbox checked={allOn} />
                </button>
              ),
              cell: (d: HitDetection) => {
                const on = selected.includes(d.id)
                return (
                  <button
                    type="button"
                    aria-label={`Select detection on ${d.hostname}`}
                    aria-pressed={on}
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelected((s) => (on ? s.filter((x) => x !== d.id) : [...s, d.id]))
                    }}
                    className="grid place-items-center"
                  >
                    <Checkbox checked={on} />
                  </button>
                )
              },
            } satisfies Column<HitDetection>,
          ]
        : []),
      { key: 'org', header: 'Organization', cell: (d) => text(d.org), filter: { value: (d) => d.org } },
      { key: 'created', header: 'Created date', cell: (d) => text(fmtDetection(d.createdAt)) },
      { key: 'timestamp', header: 'Timestamp', cell: (d) => text(fmtDetection(d.timestamp, true), 'max-w-none') },
      {
        key: 'hostname',
        header: 'Hostname',
        cell: (d) => (
          <Link to={withFlags(`/discover/assets/${d.assetId}`)} onClick={(e) => e.stopPropagation()} className="whitespace-nowrap text-link hover:underline">
            {d.hostname}
          </Link>
        ),
        searchValue: (d) => `${d.hostname} ${d.filePath ?? ''} ${d.domain ?? ''} ${d.rule ?? ''} ${d.sha256 ?? ''}`,
        filter: { value: (d) => d.hostname, search: true },
      },
      {
        key: 'severity',
        header: 'Severity',
        cell: (d) => <HuntSeverityBadge level={d.severity} />,
        filter: { value: (d) => huntSeverityLabel[d.severity], options: huntSeverityOrder.map((s) => ({ value: huntSeverityLabel[s], label: huntSeverityLabel[s] })) },
      },
      ...extraCols[ruleType].map((c) => ({ key: c.key, header: c.label, cell: c.cell })),
      {
        key: 'action',
        header: 'Action',
        width: '80px',
        cell: (d) => (
          <button
            type="button"
            aria-label={`View detection on ${d.hostname}`}
            onClick={(e) => {
              e.stopPropagation()
              onView(d)
            }}
            className="grid size-10 place-items-center rounded-md bg-primary text-fg transition-colors hover:bg-primary-hover"
          >
            <Icon icon={ViewIcon} size={20} />
          </button>
        ),
      },
    ]
    return cols.filter((c) => !hidden.includes(c.key))
  }, [hidden, ruleType, selected, allOn, all, canSelect, onView])

  const picked = all.filter((d) => selected.includes(d.id))
  const threatIds = [...new Set(picked.map((d) => d.threatId).filter(Boolean) as string[])]

  return (
    <>
      <TableBlock
        title="Hit Detections"
        count={rows?.length}
        columns={columns}
        rows={rows}
        rowKey={(d) => d.id}
        status={status}
        onRetry={onRetry}
        onRowClick={onView}
        rowClassName={(d) => (selected.includes(d.id) ? 'bg-selected-wash' : undefined)}
        searchPlaceholder="Search by hostname, path, domain, rule or hash"
        empty={{ title: 'No Results', body: 'No Results were found' }}
        error={{ title: 'Couldn’t load hit detections', body: 'Something went wrong on our side. Try again in a moment.' }}
        toolbar={
          <>
            {picked.length > 0 && (
              <span className="animate-pop flex items-center gap-2">
                <span className="text-xs whitespace-nowrap text-fg-secondary">{picked.length} selected</span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!threatIds.length}
                  title={threatIds.length ? undefined : 'The selected detections didn’t raise threats'}
                  onClick={() => navigate(withFlags(`/respond/cases/new?threats=${threatIds.join(',')}`))}
                >
                  Start new case
                </Button>
                <Button variant="secondary" size="sm" disabled={!threatIds.length} onClick={() => setAddToCase(true)}>
                  Add to existing case
                </Button>
              </span>
            )}
            <ExportMenu
              disabled={status !== 'success' || !all.length}
              onExport={(f) => toast({ tone: 'info', title: `Exporting ${picked.length || all.length} ${ruleType} detections as ${f}…`, body: 'The file will download when it’s ready.' })}
            />
            <ColumnsMenu columns={defs} hidden={hidden} onChange={setHidden} disabled={status !== 'success'} />
          </>
        }
      />
      {addToCase && <AddToExistingCaseModal threatIds={threatIds} org={picked[0]?.org} onClose={() => setAddToCase(false)} onDone={() => setSelected([])} />}
    </>
  )
}
