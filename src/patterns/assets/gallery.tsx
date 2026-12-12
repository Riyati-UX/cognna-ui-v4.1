import type { ReactNode } from 'react'
import { api } from '@/mocks/api'
import { AssetActionsMenu, ChoiceMenu, CriticalityMenu, ManageColumnsMenu, TagMenu, ValueMenu } from './menus'
import { AssetStatusBadge, CoverageBadge, CoverageBars, MonitorBadge } from './parts'
import { CoverageScore, SecurityCoverage } from './SecurityCoverage'
import { columnChoices } from './AssetsTable'

function Tile({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="text-xs text-fg-muted">{title}</span>
      {children}
    </div>
  )
}

/** /patterns gallery for Pattern / Assets / * (screens: /discover/assets, /discover/assets/:id). */
export function AssetsGallery() {
  const cat = api.assets.catalog()
  return (
    <div className="flex flex-col gap-8">
      <Tile title="Security coverage · 4/4 · 3/4 · 2/4 · 0/4 (Asset details [2.2]–[2.5]) and 1/2 · 1/1">
        <div className="grid grid-cols-2 gap-4">
          {(
            [
              [4, 4, 'full'],
              [3, 4, 'mid'],
              [2, 4, 'mid'],
              [0, 4, 'none'],
              [1, 2, 'mid'],
              [1, 1, 'full'],
            ] as const
          ).map(([e, t, l]) => (
            <SecurityCoverage key={`${e}/${t}`} enabled={e} total={t} level={l} className="rounded-xl" />
          ))}
        </div>
      </Tile>
      <Tile title="Coverage score · coverage bars · badges (Asset row)">
        <div className="flex flex-wrap items-center gap-4">
          <CoverageScore enabled={1} total={4} level="low" />
          <CoverageScore enabled={2} total={4} level="mid" />
          <CoverageScore enabled={4} total={4} level="full" />
          <CoverageBars enabled={4} total={4} level="full" />
          <CoverageBars enabled={2} total={4} level="mid" />
          <CoverageBars enabled={1} total={4} level="low" />
          <CoverageBars enabled={0} total={4} level="none" />
          <CoverageBadge level="mid" />
          <MonitorBadge protected />
          <MonitorBadge protected={false} />
          <AssetStatusBadge status="Active" />
          <AssetStatusBadge status="Inactive" />
          <AssetStatusBadge status="Quarantined" />
        </div>
      </Tile>
      <Tile title="Menus · Actions [6] · Change severity [2.1] · Department [4] · Type [4.2] · Tags [4.3] · Columns [3.6] · Export [3.7] · Time range [3.8]">
        <div className="flex flex-wrap items-start gap-4">
          <AssetActionsMenu onAction={() => {}} />
          <CriticalityMenu value="medium" onSelect={() => {}} />
          <ValueMenu label="Department" options={cat.departments.slice(0, 4)} value="Marketing" creatable onSelect={() => {}} />
          <ValueMenu label="Type" options={cat.types.slice(0, 5)} value="Workstation" onSelect={() => {}} />
          <TagMenu options={cat.tags.slice(0, 5)} value={cat.tags.slice(0, 2)} onApply={() => {}} />
          <ManageColumnsMenu columns={columnChoices} visible={columnChoices.slice(0, 6).map((c) => c.key)} onChange={() => {}} />
          <ChoiceMenu label="Export as" width={260} items={[{ id: 'pdf', label: 'PDF' }, { id: 'csv', label: 'CSV' }]} onSelect={() => {}} />
          <ChoiceMenu
            label="Time range"
            value="session"
            items={[
              { id: 'session', label: 'Since last session' },
              { id: '30d', label: 'Last 30 days' },
              { id: '60d', label: 'Last 60 days' },
              { id: '90d', label: 'Last 90 days' },
            ]}
            onSelect={() => {}}
          />
        </div>
      </Tile>
    </div>
  )
}
