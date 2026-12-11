import { useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { ArrowDown01Icon, Cancel01Icon, CloudUploadIcon, Copy01Icon, File02Icon, Loading03Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/cn'

/**
 * Size M form controls used in modals, side panels and settings forms:
 * Figma "Text Field" / "Select Field" / "Text Area Field" (2662:3468 · 2774:3838 · 2663:3599) with
 * "Field Label" + "Field Help", "Form Control / Switch", "Upload / Dropzone" + "Upload / File item".
 * Inputs are 40 px, surface/inset, border/control → border/focus; error = feedback/error.
 */

type FieldBase = {
  label?: ReactNode
  required?: boolean
  optional?: boolean
  /** Help under the field (muted) — replaced by `error` when set. */
  help?: ReactNode
  error?: string
  /** Right side of the label row (e.g. a link). */
  labelExtra?: ReactNode
  className?: string
}

export function FieldShell({ id, label, required, optional, help, error, labelExtra, className, children }: FieldBase & { id: string; children: ReactNode }) {
  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={id} className="flex items-center gap-1 text-sm font-medium">
            {label}
            {optional && <span className="font-normal text-fg-muted">(optional)</span>}
            {required && (
              <span aria-hidden className="text-required">
                *
              </span>
            )}
          </label>
          {labelExtra}
        </div>
      )}
      {children}
      {error ? (
        <p id={`${id}-help`} role="alert" className="text-xs text-error">
          {error}
        </p>
      ) : (
        help && (
          <p id={`${id}-help`} className="text-xs text-fg-muted">
            {help}
          </p>
        )
      )}
    </div>
  )
}

export const controlCls = (error?: string) =>
  cn(
    'w-full rounded-[var(--input-radius)] border bg-inset px-3 text-sm text-fg outline-none transition-colors placeholder:text-fg-muted',
    'focus:border-line-focus disabled:cursor-not-allowed disabled:opacity-60',
    error ? 'border-error-solid' : 'border-line-control hover:border-line-strong',
  )

export function InputField({
  label,
  required,
  optional,
  help,
  error,
  labelExtra,
  className,
  prefix,
  suffix,
  ...input
}: FieldBase & Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> & { prefix?: ReactNode; suffix?: ReactNode }) {
  const id = useId()
  return (
    <FieldShell id={id} {...{ label, required, optional, help, error, labelExtra, className }}>
      <div className="relative flex items-center">
        {prefix && <span className="pointer-events-none absolute left-3 flex text-fg-muted">{prefix}</span>}
        <input
          id={id}
          aria-invalid={!!error || undefined}
          aria-describedby={error || help ? `${id}-help` : undefined}
          aria-required={required || undefined}
          className={cn(controlCls(error), 'h-10', !!prefix && 'pl-9', !!suffix && 'pr-10')}
          {...input}
        />
        {suffix && <span className="absolute right-2 flex">{suffix}</span>}
      </div>
    </FieldShell>
  )
}

export function TextAreaField({
  label,
  required,
  optional,
  help,
  error,
  labelExtra,
  className,
  maxLength,
  rows = 3,
  ...ta
}: FieldBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  const len = String(ta.value ?? '').length
  return (
    <FieldShell id={id} {...{ label, required, optional, help, error, labelExtra, className }}>
      <div className="relative">
        <textarea
          id={id}
          rows={rows}
          maxLength={maxLength}
          aria-invalid={!!error || undefined}
          aria-required={required || undefined}
          className={cn(controlCls(error), 'resize-none py-3', maxLength && 'pb-7')}
          {...ta}
        />
        {maxLength && (
          <span className="pointer-events-none absolute right-3 bottom-2 text-2xs text-fg-muted">
            {len}/{maxLength}
          </span>
        )}
      </div>
    </FieldShell>
  )
}

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

/** Native select (keyboard + screen readers for free), styled as the DS Select Field. */
export function SelectField({
  label,
  required,
  optional,
  help,
  error,
  labelExtra,
  className,
  options,
  placeholder,
  ...select
}: FieldBase & SelectHTMLAttributes<HTMLSelectElement> & { options: SelectOption[]; placeholder?: string }) {
  const id = useId()
  return (
    <FieldShell id={id} {...{ label, required, optional, help, error, labelExtra, className }}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={!!error || undefined}
          aria-required={required || undefined}
          className={cn(controlCls(error), 'h-10 appearance-none pr-9', !select.value && 'text-fg-muted')}
          {...select}
        >
          {placeholder !== undefined && (
            <option value="" disabled className="bg-raised">
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled} className="bg-raised text-fg">
              {o.label}
            </option>
          ))}
        </select>
        <Icon icon={ArrowDown01Icon} size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-fg-muted" />
      </div>
    </FieldShell>
  )
}

/** Figma: "Form Control / Switch" (2664:4525). */
export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
  size = 'md',
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label?: ReactNode
  description?: ReactNode
  disabled?: boolean
  size?: 'sm' | 'md'
}) {
  const id = useId()
  const track = size === 'sm' ? 'h-4 w-7' : 'h-5 w-9'
  const knob = size === 'sm' ? 'size-3' : 'size-4'
  const shift = size === 'sm' ? 'translate-x-3' : 'translate-x-4'
  return (
    <label htmlFor={id} className={cn('inline-flex items-start gap-3', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line-focus',
          track,
          checked ? 'bg-primary' : 'bg-control-hover',
        )}
      >
        <span className={cn('rounded-full bg-[var(--text-primary)] shadow transition-transform', knob, checked && shift)} />
      </button>
      {(label || description) && (
        <span className="flex flex-col gap-0.5">
          {label && <span className="text-sm font-medium">{label}</span>}
          {description && <span className="text-xs text-fg-muted">{description}</span>}
        </span>
      )}
    </label>
  )
}

export interface UploadedFile {
  name: string
  size: number
}

const fmtSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`)

/**
 * Figma: "Upload / Dropzone" + "Upload / File item". Click or drop one file; shows a short fake upload
 * progress, then the file item with Remove. `accept` limits types; `maxSize` (bytes) rejects large files.
 */
export function UploadField({
  label,
  required,
  optional,
  help = 'Drag & drop a file here or click to browse',
  error,
  className,
  accept,
  maxSize = 50e6,
  value,
  onChange,
  hint,
}: FieldBase & {
  accept?: string
  maxSize?: number
  value: UploadedFile | null
  onChange: (f: UploadedFile | null) => void
  /** Second line in the dropzone, e.g. "ZIP, MSI or EXE · up to 50 MB". */
  hint?: string
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const take = (f: File | undefined) => {
    if (!f) return
    if (f.size > maxSize) {
      setLocalError(`This file is ${fmtSize(f.size)}. The limit is ${fmtSize(maxSize)}.`)
      return
    }
    setLocalError(null)
    setUploading(true)
    setTimeout(() => {
      setUploading(false)
      onChange({ name: f.name, size: f.size })
    }, 900)
  }
  return (
    <FieldShell id={id} {...{ label, required, optional, error: error ?? localError ?? undefined, className }}>
      {value ? (
        <div className="animate-pop flex items-center gap-3 rounded-[var(--input-radius)] border border-line-control bg-inset px-3 py-3">
          <span className="grid size-9 place-items-center rounded-md bg-[var(--tone-blue-bg)] text-[var(--tone-blue-fg)]">
            <Icon icon={File02Icon} size={18} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm font-medium">{value.name}</span>
            <span className="flex items-center gap-1 text-xs text-success">
              <Icon icon={Tick02Icon} size={12} /> Uploaded · {fmtSize(value.size)}
            </span>
          </span>
          <button type="button" aria-label={`Remove ${value.name}`} onClick={() => onChange(null)} className="grid size-8 place-items-center rounded-md text-fg-secondary hover:bg-control-hover">
            <Icon icon={Cancel01Icon} size={16} />
          </button>
        </div>
      ) : (
        <button
          id={id}
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => (e.preventDefault(), setOver(true))}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setOver(false)
            take(e.dataTransfer.files[0])
          }}
          disabled={uploading}
          className={cn(
            'flex w-full items-center gap-3 rounded-[var(--input-radius)] border border-dashed px-4 py-4 text-left transition-colors',
            over ? 'border-line-focus bg-selected' : error || localError ? 'border-error-solid' : 'border-line-control hover:bg-control-hover',
          )}
        >
          <Icon icon={uploading ? Loading03Icon : CloudUploadIcon} size={24} className={cn('shrink-0 text-fg-secondary', uploading && 'animate-spin')} />
          <span className="flex flex-col">
            <span className="text-sm font-medium">{uploading ? 'Uploading…' : help}</span>
            {hint && <span className="text-xs text-fg-muted">{hint}</span>}
          </span>
        </button>
      )}
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => (take(e.target.files?.[0]), (e.target.value = ''))} />
    </FieldShell>
  )
}

/** Read-only value with a Copy button (tokens, keys, commands). Calls onCopied after copying. */
export function CopyField({ label, value, mono = true, onCopied, help }: { label?: ReactNode; value: string; mono?: boolean; onCopied?: () => void; help?: ReactNode }) {
  const id = useId()
  const [done, setDone] = useState(false)
  return (
    <FieldShell id={id} label={label} help={help}>
      <div className="flex items-center gap-2 rounded-[var(--input-radius)] border border-line-control bg-inset py-1 pr-1 pl-3">
        <code id={id} className={cn('min-w-0 flex-1 truncate text-sm text-fg', !mono && 'font-sans')}>
          {value}
        </code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(value).catch(() => {})
            setDone(true)
            onCopied?.()
            setTimeout(() => setDone(false), 1500)
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line-overlay bg-control px-3 text-xs font-medium hover:bg-secondary-hover"
        >
          <Icon icon={done ? Tick02Icon : Copy01Icon} size={14} />
          {done ? 'Copied' : 'Copy'}
        </button>
      </div>
    </FieldShell>
  )
}
