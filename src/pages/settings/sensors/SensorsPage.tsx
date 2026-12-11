/**
 * Settings › Manage Sensors (Figma section 87:3016).
 *   Super user  — "Pattern / Sensors / Versions": manage versions per sensor type + install type.
 *   MSSP / client — "Pattern / Sensors / <type>": download & install view (tokens, files, guide).
 *
 * URL flags (combine with ?role=super|mssp|client):
 *   ?sensor=windows-endpoint|mac-linux-endpoint|kubernetes|log-forwarder|windows-server|linux-server   tab
 *   ?install=manual|mass|node|cluster          super: selected installation type
 *   ?modal=add | guide                          open Add new sensor / Installation guide panel
 *   ?state=loading|empty|error                  page data states (empty = "No sensors")
 *   ?sensorSave=error                           Add / edit sensor fails (error banner in the modal)
 *   ?sensorAction=error                         Activate / default / deactivate / delete fails
 *   ?delay=1500                                 slower mock network
 */
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TableEmptyState } from '@/components/blocks/TableEmptyState'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { useMockQuery } from '@/hooks/useMockQuery'
import { api } from '@/mocks/api'
import { currentRole } from '@/mocks/session'
import type { InstallTypeId, SensorTypeId, SensorVersion } from '@/mocks/settings/sensors'
import { AddSensorModal } from '@/patterns/sensors/AddSensorModal'
import { InstallationGuidePanel } from '@/patterns/sensors/InstallationGuidePanel'
import { SensorInstallSkeleton, SensorInstallView } from '@/patterns/sensors/SensorInstallView'
import { SensorVersionConfirm, type ConfirmKind } from '@/patterns/sensors/SensorVersionDialogs'
import { SensorVersions, type VersionAction } from '@/patterns/sensors/SensorVersions'

export function SensorsPage() {
  const role = currentRole()
  const [params, setParams] = useSearchParams()
  const toast = useToast()

  const types = useMockQuery(api.sensors.getTypes)
  const typeId = (params.get('sensor') as SensorTypeId) || 'windows-endpoint'
  const type = types.data?.find((t) => t.id === typeId) ?? types.data?.[0]

  const setParam = (k: string, v: string | null) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (v === null) n.delete(k)
        else n.set(k, v)
        return n
      },
      { replace: true },
    )

  const loadVersions = useCallback(() => api.sensors.getVersions(typeId), [typeId])
  const versions = useMockQuery(loadVersions)
  const loadDefault = useCallback(() => api.sensors.getDefaultVersion(typeId), [typeId])
  const defaultVersion = useMockQuery(loadDefault)

  const installParam = params.get('install') as InstallTypeId | null
  const installType = type?.installTypes.find((i) => i.id === installParam)?.id ?? type?.installTypes[0]?.id ?? 'manual'

  const [modal, setModal] = useState<'add' | 'guide' | null>(() => (params.get('modal') === 'add' || params.get('modal') === 'guide' ? (params.get('modal') as 'add' | 'guide') : null))
  const [editing, setEditing] = useState<SensorVersion | null>(null)
  const [guideFor, setGuideFor] = useState<SensorVersion | null>(null)
  const [confirm, setConfirm] = useState<{ kind: ConfirmKind; v: SensorVersion } | null>(null)
  const [highlight, setHighlight] = useState<string | null>(null)
  const flash = (id: string) => {
    setHighlight(id)
    setTimeout(() => setHighlight((h) => (h === id ? null : h)), 1800)
  }
  /** After a mutation show the fresh list without flashing skeletons (mock data is updated in memory). */
  const [local, setLocal] = useState<{ type: SensorTypeId; rows: SensorVersion[] } | null>(null)
  const rows = local?.type === typeId ? local.rows : versions.data
  const sync = async () => {
    const fresh = await api.sensors.getVersions(typeId).catch(() => null)
    if (fresh) setLocal({ type: typeId, rows: fresh })
    else versions.refetch()
  }

  const closeModal = () => {
    setModal(null)
    setEditing(null)
    setGuideFor(null)
    if (params.get('modal')) setParam('modal', null)
  }

  const onAction = (a: VersionAction, v: SensorVersion) => {
    if (a === 'edit') {
      setEditing(v)
      setModal('add')
    } else if (a === 'mark-default' && v.isDefault) {
      toast({ tone: 'info', title: `${v.version} is already the default version` })
    } else setConfirm({ kind: a, v })
  }

  const runConfirm = async (newDefault?: string) => {
    if (!confirm) return
    const { kind, v } = confirm
    const fn = {
      activate: () => api.sensors.activate(typeId, v.id),
      'mark-default': () => api.sensors.markDefault(typeId, v.id),
      deactivate: () => api.sensors.deactivate(typeId, v.id, newDefault),
      delete: () => api.sensors.remove(typeId, v.id, newDefault),
    }[kind]
    await fn()
    setConfirm(null)
    await sync()
    if (kind !== 'delete') flash(v.id)
    const done = { activate: 'activated', 'mark-default': 'is now the default version', deactivate: 'deactivated', delete: 'deleted' }[kind]
    toast({ tone: 'success', title: `${v.version} ${done}` })
  }

  const guide = (mode: 'download' | 'preview', v: SensorVersion | undefined | null) => {
    if (!v) return toast({ tone: 'warning', title: 'No default version', body: 'Mark a version as default to share its installation guide.' })
    if (mode === 'download') return toast({ tone: 'success', title: 'Download started', body: v.guideFile?.name ?? 'Installation guide.pdf' })
    setGuideFor(v)
    setModal('guide')
  }

  const guideVersion = guideFor ?? (modal === 'guide' ? (role === 'super' ? rows?.find((v) => v.isDefault && v.installType === installType) : defaultVersion.data) : null)

  return (
    <>
      {role === 'super' && <h1 className="text-[32px] leading-tight font-bold">Manage Sensors</h1>}

      {types.status === 'error' ? (
        <TableEmptyState type="error" onAction={types.refetch} title="We couldn’t load sensors" />
      ) : (
        <>
          {types.status === 'loading' ? (
            <div className="flex gap-2" aria-busy="true">
              {[150, 190, 120, 140, 150, 130].map((w, i) => (
                <div key={i} className="skeleton h-[52px] !rounded-xl" style={{ width: w }} />
              ))}
            </div>
          ) : (
            <Tabs
              label="Sensor type"
              items={types.data.map((t) => ({ id: t.id, label: t.label }))}
              value={type!.id}
              onChange={(id) =>
                setParams(
                  (p) => {
                    const n = new URLSearchParams(p)
                    n.set('sensor', id)
                    n.delete('install')
                    return n
                  },
                  { replace: true },
                )
              }
            />
          )}

          {role === 'super'
            ? type && (
                <SensorVersions
                  key={type.id}
                  type={type}
                  versions={versions.status === 'success' ? rows : undefined}
                  status={versions.status}
                  onRetry={versions.refetch}
                  installType={installType}
                  onInstallType={(id) => setParam('install', id)}
                  onNew={() => setModal('add')}
                  onAction={onAction}
                  onGuide={guide}
                  highlightId={highlight}
                />
              )
            : type &&
              (defaultVersion.status === 'loading' || types.status === 'loading' ? (
                <SensorInstallSkeleton />
              ) : defaultVersion.status === 'error' ? (
                <TableEmptyState type="error" onAction={defaultVersion.refetch} title="We couldn’t load the installation details" />
              ) : (
                <div key={type.id}>
                  <SensorInstallView
                    type={type}
                    guideDisabled={!defaultVersion.data}
                    onDownloadGuide={() => guide('download', defaultVersion.data)}
                    onPreviewGuide={() => guide('preview', defaultVersion.data)}
                  />
                </div>
              ))}
          {role === 'super' && !type && types.status === 'loading' && <SensorVersionsLoading />}
        </>
      )}

      {modal === 'add' && role === 'super' && types.data && (
        <AddSensorModal
          types={types.data}
          initialType={typeId}
          editing={editing ?? undefined}
          isTaken={api.sensors.isVersionTaken}
          onClose={closeModal}
          onSubmit={async (t, input) => {
            const saved = editing ? await api.sensors.updateVersion(t, editing.id, input) : await api.sensors.addVersion(t, input)
            closeModal()
            toast({ tone: 'success', title: editing ? `${input.version} saved` : `${input.version} added`, body: types.data?.find((x) => x.id === t)?.label })
            setParams(
              (p) => {
                const n = new URLSearchParams(p)
                n.set('sensor', t)
                n.set('install', input.installType)
                n.delete('modal')
                return n
              },
              { replace: true },
            )
            if (t === typeId) await sync()
            flash(saved.id)
          }}
        />
      )}

      {modal === 'guide' && type && guideVersion && <InstallationGuidePanel sensorLabel={type.label} version={guideVersion} onClose={closeModal} />}

      {confirm && (
        <SensorVersionConfirm
          kind={confirm.kind}
          version={confirm.v}
          candidates={(rows ?? []).filter((x) => x.installType === confirm.v.installType)}
          onConfirm={runConfirm}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  )
}

function SensorVersionsLoading() {
  return <div className="skeleton h-[560px] !rounded-[20px]" aria-hidden />
}
