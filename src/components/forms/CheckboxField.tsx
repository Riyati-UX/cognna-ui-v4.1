import { Checkbox } from '@/components/ui/Checkbox'

/** Figma: "Form Control / Checkbox Field" (265:47146), Size S, no description. Whole row is the hit target. */
export function CheckboxField({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <Checkbox
        checked={checked}
        size="S"
        className="peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-line-focus"
      />
      {label}
    </label>
  )
}
