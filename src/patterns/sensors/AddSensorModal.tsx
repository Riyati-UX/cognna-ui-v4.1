import { useState } from 'react'
import { InformationCircleIcon } from '@hugeicons/core-free-icons'
import { InputField, SelectField, TextAreaField, UploadField, type UploadedFile } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { NotificationBanner } from '@/components/ui/NotificationBanner'
import type { InstallTypeId, SensorType, SensorTypeId, SensorVersion } from '@/mocks/settings/sensors'
import type { SensorVersionInput } from '@/mocks/settings/sensors'

const exts = {
  guide: ['.pdf'],
  script: ['.msi', '.deb', '.rpm', '.pkg', '.sig', '.ps1', '.sh', '.zip'],
  gpo: ['.zip'],
  manifest: ['.yml', '.yaml'],
}
const extHelp = {
  guide: 'Supported file type is only: (.pdf)',
  script: 'Supported file types are only: (.msi, .deb, .rpm, .pkg, .sig, .ps1, .sh, and .zip)',
  gpo: 'Supported file type is only: (.zip)',
  manifest: 'Supported file types are only: (.yml, and .yaml)',
}
const urlPh = {
  guide: 'File URL (Ex. https://www.ex.com/files/your-file.pdf)',
  script: 'File URL (Ex. https://www.ex.com/files/your-file.zip)',
  gpo: 'File URL (Ex. https://www.ex.com/files/your-file.zip)',
  manifest: 'File URL (Ex. https://www.ex.com/files/your-file.yml)',
}
type FileKind = keyof typeof exts

function urlError(u: string) {
  if (!u.trim()) return undefined
  try {
    const x = new URL(u.trim())
    return x.protocol === 'https:' && x.hostname.includes('.') ? undefined : 'Invalid file URL. Please enter a valid HTTPS link.'
  } catch {
    return 'Invalid file URL. Please enter a valid HTTPS link.'
  }
}

function Help({ children }: { children: string }) {
  return (
    <span className="inline-flex items-start gap-1.5">
      <Icon icon={InformationCircleIcon} size={14} className="mt-px shrink-0" />
      {children}
    </span>
  )
}

/** Upload a file OR attach a URL (Figma: dropzone + help + URL field; one hides the other once set). */
function FileOrUrl({
  label,
  kind,
  file,
  url,
  onFile,
  onUrl,
  error,
  onBlurUrl,
}: {
  label: string
  kind: FileKind
  file: UploadedFile | null
  url: string
  onFile: (f: UploadedFile | null) => void
  onUrl: (u: string) => void
  error?: string
  onBlurUrl?: () => void
}) {
  const [typeError, setTypeError] = useState<string>()
  return (
    <div className="flex flex-col gap-3">
      {!url && (
        <UploadField
          label={label}
          required
          accept={exts[kind].join(',')}
          maxSize={25e6}
          help="Drag & drop a file or browse"
          hint={`${exts[kind].join(', ').toUpperCase().replaceAll('.', '')} · up to 25 MB`}
          value={file}
          error={typeError}
          onChange={(f) => {
            if (f && !exts[kind].some((e) => f.name.toLowerCase().endsWith(e))) {
              setTypeError(`This file type isn’t supported. ${extHelp[kind]}`)
              return
            }
            setTypeError(undefined)
            onFile(f)
          }}
        />
      )}
      {!file && (
        <InputField
          label={url ? label : undefined}
          required={!!url}
          aria-label={url ? undefined : `${label} URL`}
          type="url"
          inputMode="url"
          value={url}
          placeholder={urlPh[kind]}
          onChange={(e) => onUrl(e.target.value)}
          onBlur={onBlurUrl}
          error={error}
          help={url ? undefined : <Help>{extHelp[kind]}</Help>}
        />
      )}
    </div>
  )
}

const emptyInput = (installType: InstallTypeId | ''): Omit<SensorVersionInput, 'installType'> & { installType: InstallTypeId | '' } => ({
  version: '',
  installType,
  guide: '',
  guideFile: null,
  guideUrl: '',
  scriptUrl: '',
  scriptFile: null,
  extraUrl: '',
  extraFile: null,
})

/**
 * Figma: "Sensors / Add sensor modal" — initial (87:7783), Windows filled (87:8153), Kubernetes (87:8564), error (87:8899).
 * Asset type → Version (unique per type) → Installation type → guide text → guide file OR URL → Script file
 * (+ GPO file for Mass installation, Manifest file for Kubernetes cluster). Primary stays disabled until the
 * required fields are filled; URL / duplicate errors show on blur and on submit; a failed save shows the banner.
 * Edit mode (row pencil) reuses it prefilled.
 */
export function AddSensorModal({
  types,
  initialType,
  editing,
  isTaken,
  onSubmit,
  onClose,
}: {
  types: SensorType[]
  initialType: SensorTypeId
  editing?: SensorVersion
  isTaken: (type: SensorTypeId, version: string, exceptId?: string) => boolean
  onSubmit: (type: SensorTypeId, input: SensorVersionInput) => Promise<unknown>
  onClose: () => void
}) {
  const [typeId, setTypeId] = useState<SensorTypeId | ''>(editing ? initialType : '')
  const [f, setF] = useState(() => (editing ? { ...editing } : emptyInput('')))
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  const touch = (k: string) => setTouched((t) => ({ ...t, [k]: true }))

  const type = types.find((t) => t.id === typeId)
  const extra: FileKind | null = f.installType === 'mass' ? 'gpo' : f.installType === 'cluster' ? 'manifest' : null

  const errors = {
    version:
      typeId && f.version.trim() && isTaken(typeId, f.version, editing?.id)
        ? `Version ${f.version.trim()} already exists for ${type?.label}. Please use a unique version.`
        : undefined,
    guideUrl: urlError(f.guideUrl),
    scriptUrl: urlError(f.scriptUrl),
    extraUrl: urlError(f.extraUrl),
  }
  const complete =
    !!typeId &&
    !!f.version.trim() &&
    !!f.installType &&
    !!(f.guideFile || f.guideUrl.trim()) &&
    !!(f.scriptFile || f.scriptUrl.trim()) &&
    (!extra || !!(f.extraFile || f.extraUrl.trim()))
  const show = (k: keyof typeof errors) => (touched[k] || touched.submit ? errors[k] : undefined)

  const submit = async () => {
    setTouched((t) => ({ ...t, submit: true }))
    if (!complete || Object.values(errors).some(Boolean) || !typeId || !f.installType) return
    setBusy(true)
    setFailed(false)
    try {
      const { version, installType, guide, guideFile, guideUrl, scriptUrl, scriptFile, extraUrl, extraFile } = f
      await onSubmit(typeId, {
        version: version.trim(),
        installType: installType as InstallTypeId,
        guide,
        guideFile,
        guideUrl: guideUrl.trim(),
        scriptUrl: scriptUrl.trim(),
        scriptFile,
        extraUrl: extra ? extraUrl.trim() : '',
        extraFile: extra ? extraFile : null,
      })
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <Modal
      title={editing ? `Edit sensor · ${editing.version}` : 'Add new sensor'}
      onClose={onClose}
      busy={busy}
      footer={
        <div className="flex w-full flex-col gap-3">
          <Button size="lg" onClick={submit} loading={busy} disabled={!complete}>
            {busy ? (editing ? 'Saving…' : 'Adding…') : editing ? 'Save changes' : 'Add new Sensor'}
          </Button>
          <Button size="lg" variant="secondary" className="!bg-transparent" onClick={onClose} disabled={busy}>
            No, Cancel
          </Button>
        </div>
      }
    >
      <form
        className="flex flex-col gap-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {failed && (
          <NotificationBanner tone="error" title={editing ? 'Unable to save sensor. Please try again later.' : 'Unable to add sensor. Please try again later.'} className="animate-pop" />
        )}
        <SelectField
          label="Asset type"
          required
          placeholder="Select Asset Type"
          value={typeId}
          disabled={!!editing}
          options={types.map((t) => ({ value: t.id, label: t.label }))}
          onChange={(e) => {
            setTypeId(e.target.value as SensorTypeId)
            const next = types.find((t) => t.id === e.target.value)
            set('installType', next?.installTypes.length === 1 ? next.installTypes[0].id : '')
          }}
        />
        <InputField
          label="Version"
          required
          value={f.version}
          placeholder="e.g. V1.036"
          onChange={(e) => set('version', e.target.value)}
          onBlur={() => touch('version')}
          error={show('version')}
          help={<Help>Version must be unique</Help>}
        />
        <SelectField
          label="Installation Type"
          required
          placeholder="Select type"
          value={f.installType}
          disabled={!type || !!editing}
          options={(type?.installTypes ?? []).map((t) => ({ value: t.id, label: t.label.replace(/ (\w)/, (m) => m.toUpperCase()) }))}
          onChange={(e) => set('installType', e.target.value as InstallTypeId)}
        />
        <TextAreaField
          label="Installation guide"
          rows={3}
          value={f.guide}
          placeholder="Start describing the installation guide…"
          onChange={(e) => set('guide', e.target.value)}
        />
        <FileOrUrl
          label="Upload file OR attach the URL link"
          kind="guide"
          file={f.guideFile}
          url={f.guideUrl}
          onFile={(x) => set('guideFile', x)}
          onUrl={(u) => set('guideUrl', u)}
          onBlurUrl={() => touch('guideUrl')}
          error={show('guideUrl')}
        />
        <FileOrUrl
          label="Script File"
          kind="script"
          file={f.scriptFile}
          url={f.scriptUrl}
          onFile={(x) => set('scriptFile', x)}
          onUrl={(u) => set('scriptUrl', u)}
          onBlurUrl={() => touch('scriptUrl')}
          error={show('scriptUrl')}
        />
        {extra && (
          <FileOrUrl
            key={extra}
            label={extra === 'gpo' ? 'GPO File' : 'Manifest File'}
            kind={extra}
            file={f.extraFile}
            url={f.extraUrl}
            onFile={(x) => set('extraFile', x)}
            onUrl={(u) => set('extraUrl', u)}
            onBlurUrl={() => touch('extraUrl')}
            error={show('extraUrl')}
          />
        )}
      </form>
    </Modal>
  )
}
