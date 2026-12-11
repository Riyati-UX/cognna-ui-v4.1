import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { sensorTypesSeed, sensorVersionsSeed, type InstallTypeId } from '@/mocks/settings/sensors'
import { AddSensorModal } from './AddSensorModal'
import { InstallationGuidePanel } from './InstallationGuidePanel'
import { CredentialRow, GuideRow, SecretValue, SensorInstallSkeleton, SensorInstallView } from './SensorInstallView'
import { SensorVersionConfirm, type ConfirmKind } from './SensorVersionDialogs'
import { SensorVersions } from './SensorVersions'

/** Pattern gallery for /patterns — every Sensors pattern variant. */
const noop = () => {}

function S({ title, node, children }: { title: string; node: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-alpha-50 p-6">
      <header className="flex items-baseline justify-between">
        <h2 className="text-lg font-medium">{title}</h2>
        <span className="text-xs text-fg-muted">Figma {node}</span>
      </header>
      {children}
    </section>
  )
}
function V({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xs text-fg-muted">{name}</figcaption>
      {children}
    </figure>
  )
}

export function SensorsGallery() {
  const win = sensorTypesSeed[0]
  const k8s = sensorTypesSeed.find((t) => t.id === 'kubernetes')!
  const [install, setInstall] = useState<InstallTypeId>('manual')
  const [k8sInstall, setK8sInstall] = useState<InstallTypeId>('node')
  const [open, setOpen] = useState<null | 'add' | 'guide' | ConfirmKind | 'deactivate-default'>(null)
  const versions = sensorVersionsSeed['windows-endpoint']
  const def = versions.find((v) => v.isDefault)!
  const other = versions.find((v) => !v.isDefault && v.installType === def.installType)!

  return (
    <div className="flex flex-col gap-6">
      <S title="Sensors / Versions" node="87:3020 · 87:4350 · 87:5090">
        <V name="Windows Endpoint">
          <SensorVersions type={win} versions={versions} status="success" installType={install} onInstallType={setInstall} onNew={() => setOpen('add')} onAction={noop} onGuide={() => setOpen('guide')} />
        </V>
        <V name="Kubernetes">
          <SensorVersions type={k8s} versions={sensorVersionsSeed.kubernetes} status="success" installType={k8sInstall} onInstallType={setK8sInstall} onNew={noop} onAction={noop} onGuide={noop} />
        </V>
        <div className="grid grid-cols-3 gap-4">
          <V name="Loading">
            <SensorVersions type={win} versions={undefined} status="loading" installType="manual" onInstallType={noop} onNew={noop} onAction={noop} onGuide={noop} />
          </V>
          <V name="Empty">
            <SensorVersions type={win} versions={[]} status="success" installType="manual" onInstallType={noop} onNew={noop} onAction={noop} onGuide={noop} />
          </V>
          <V name="Error">
            <SensorVersions type={win} versions={undefined} status="error" onRetry={noop} installType="manual" onInstallType={noop} onNew={noop} onAction={noop} onGuide={noop} />
          </V>
        </div>
      </S>

      {sensorTypesSeed.map((t) => (
        <S key={t.id} title={`Sensors / ${t.label}`} node="157:368473–157:368477 · 87:5444">
          <SensorInstallView type={t} onDownloadGuide={noop} onPreviewGuide={() => setOpen('guide')} />
        </S>
      ))}
      <S title="Sensors / Install view loading" node="—">
        <SensorInstallSkeleton />
      </S>

      <S title="Sensors / Credential row" node="157:368473">
        <CredentialRow label="Enrollment Token">
          <SecretValue label="Enrollment Token" value="cgn_enr_7f3a9c21b8e44d0f9a6e" />
        </CredentialRow>
        <GuideRow onDownload={noop} onPreview={() => setOpen('guide')} />
        <GuideRow bare onDownload={noop} onPreview={() => setOpen('guide')} />
      </S>

      <S title="Sensors / Add sensor modal · guide panel · confirms" node="87:7783 · 87:6628 · 87:6976–87:7489">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setOpen('add')}>Add new sensor</Button>
          <Button variant="secondary" onClick={() => setOpen('guide')}>Installation guide</Button>
          {(['activate', 'mark-default', 'deactivate', 'delete'] as const).map((k) => (
            <Button key={k} variant="secondary" onClick={() => setOpen(k)}>
              {k}
            </Button>
          ))}
          <Button variant="secondary" onClick={() => setOpen('deactivate-default')}>
            deactivate default
          </Button>
        </div>
      </S>

      {open === 'add' && <AddSensorModal types={sensorTypesSeed} initialType="windows-endpoint" isTaken={(_, v) => versions.some((x) => x.version.toLowerCase() === v.trim().toLowerCase())} onSubmit={async () => setOpen(null)} onClose={() => setOpen(null)} />}
      {open === 'guide' && <InstallationGuidePanel sensorLabel={win.label} version={def} onClose={() => setOpen(null)} />}
      {open && open !== 'add' && open !== 'guide' && (
        <SensorVersionConfirm
          kind={open === 'deactivate-default' ? 'deactivate' : open}
          version={open === 'deactivate-default' || open === 'delete' ? def : other}
          candidates={versions.filter((v) => v.installType === def.installType)}
          onConfirm={async () => setOpen(null)}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  )
}
