import { useState } from 'react'
import { InformationCircleIcon, LockPasswordIcon, ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons'
import { CheckboxField } from '@/components/forms/CheckboxField'
import { InputField, UploadField, type UploadedFile } from '@/components/forms/Fields'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { StackedFooter } from './shared'

/**
 * Figma: MarketPlace offer upload modals — "Activate offer request" (78:93366 · uploaded 78:94356),
 * "Add new version" (78:99278 · uploaded 78:100252), "Upload file" with "File is password protected" (78:101236).
 * Upload File is required; ticking "File is password protected" asks for the file password.
 */
export function OfferFileModal({
  title,
  offerName,
  submitLabel,
  busy,
  onSubmit,
  onClose,
}: {
  title: string
  offerName?: string
  submitLabel: string
  busy?: boolean
  onSubmit: (file: UploadedFile) => void
  onClose: () => void
}) {
  const [file, setFile] = useState<UploadedFile | null>(null)
  const [locked, setLocked] = useState(false)
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [tried, setTried] = useState(false)
  const pwError = locked && !password.trim() ? 'Enter the file password.' : undefined
  const fileError = !file ? 'Upload a file.' : undefined

  const submit = () => {
    setTried(true)
    if (fileError || pwError || !file) return
    onSubmit(file)
  }

  return (
    <Modal
      title={title}
      busy={busy}
      onClose={onClose}
      footer={
        <StackedFooter>
          <Button size="lg" loading={busy} disabled={!file} onClick={submit}>
            {submitLabel}
          </Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            No, Cancel
          </Button>
        </StackedFooter>
      }
    >
      <div className="flex flex-col gap-4">
        {offerName && (
          <p className="text-sm text-fg-secondary">
            Offer name: <span className="font-medium text-fg">{offerName}</span>
          </p>
        )}
        <div className="flex flex-col gap-2">
          <UploadField
            label="Upload File"
            required
            accept=".pdf,.docx,.xlsx,.csv,.zip"
            maxSize={25e6}
            help="Drag & drop a file or browse"
            hint="PDF, DOCX, XLSX, CSV, ZIP · up to 25 MB"
            value={file}
            onChange={setFile}
            error={tried ? fileError : undefined}
          />
          {!file && (
            <p className="flex items-center gap-1 text-xs text-fg-muted">
              <Icon icon={InformationCircleIcon} size={14} /> File should not be password protected
            </p>
          )}
        </div>
        <CheckboxField label="File is password protected" checked={locked} onChange={setLocked} />
        {locked && (
          <InputField
            aria-label="File password"
            placeholder="Enter file password"
            type={show ? 'text' : 'password'}
            autoComplete="off"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={tried ? pwError : undefined}
            prefix={<Icon icon={LockPasswordIcon} size={18} />}
            suffix={
              <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover">
                <Icon icon={show ? ViewOffIcon : ViewIcon} size={18} />
              </button>
            }
          />
        )}
      </div>
    </Modal>
  )
}
