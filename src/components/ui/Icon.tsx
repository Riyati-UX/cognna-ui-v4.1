import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'

/**
 * DS icons = Hugeicons (stroke-rounded). Figma layer names map 1:1:
 * "user-multiple-02" -> UserMultiple02Icon from '@hugeicons/core-free-icons'.
 * Outline only; colour comes from currentColor (DS "icon/current").
 */
export type { IconSvgElement }

export function Icon({
  icon,
  size = 20,
  className,
  strokeWidth = 1.5,
  label,
}: {
  icon: IconSvgElement
  size?: number
  className?: string
  strokeWidth?: number
  label?: string
}) {
  return (
    <HugeiconsIcon
      icon={icon}
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    />
  )
}
