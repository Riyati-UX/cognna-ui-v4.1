import { useCallback, useMemo, useState } from 'react'
import { TableBlock, type Column } from '@/components/blocks/TableBlock'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { techniqueCode, type IntelRule } from '@/mocks/detect/threatIntel'
import { ExportMenu, type ExportFormat } from '@/patterns/vuln-detections/ExportMenu'
import { ruleColumns } from './TechniqueDrawer'

/**
 * Figma: "[4]. Threat Intelligence / Rules" (340:11344) — Table Block "Rules ( 1,248 )", search by rule
 * title, Export ▾; states [4.1] search results · [4.2] no results · [4.3] loading · [4.4] error.
 * Adds a Technique column (filterable) so the drawer's Expand lands filtered on its technique.
 */
export function RulesTable({ technique }: { technique?: string }) {
  const fetchRules = useCallback(() => api.threatIntel.rules(), [])
  const q = useMockQuery(fetchRules)
  const toast = useToast()
  const [exporting, setExporting] = useState(false)

  const columns = useMemo<Column<IntelRule>[]>(() => {
    const [id, name, desc] = ruleColumns(false)
    return [
      id,
      name,
      { ...desc, width: '38%' },
      {
        key: 'technique',
        header: 'Technique',
        width: '140px',
        cell: (r) => [...new Set(r.techniqueIds.map(techniqueCode))].join(', '),
        searchValue: (r) => r.techniqueIds.join(' '),
        filter: { value: (r) => r.techniqueIds.map(techniqueCode), search: true },
      },
    ]
  }, [])

  const onExport = async (f: ExportFormat) => {
    setExporting(true)
    try {
      await api.threatIntel.exportCoverage(f)
      toast({ tone: 'success', title: 'Export started', body: `We’ll download the rules list as ${f} when it’s ready.` })
    } catch {
      toast({ tone: 'error', title: 'Couldn’t export the rules', body: 'Something went wrong. Try again in a moment.' })
    } finally {
      setExporting(false)
    }
  }

  return (
    <TableBlock
      title="Rules"
      count={q.data?.length}
      columns={columns}
      rows={q.data}
      rowKey={(r) => r.id}
      status={q.status}
      onRetry={q.refetch}
      pageSize={10}
      pageSizes={[10, 20, 50]}
      searchPlaceholder="Search by rule title"
      initialFilters={technique ? { technique: [technique] } : undefined}
      toolbar={<ExportMenu onExport={onExport} busy={exporting} disabled={q.status !== 'success' || !q.data?.length} />}
      empty={{ title: 'No rules yet', body: 'Rules show up here once detections are mapped to MITRE ATT&CK techniques.' }}
      error={{ title: 'We couldn’t load the rules', body: 'Something went wrong on our side. Try again.' }}
    />
  )
}
