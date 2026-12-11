import { Copy01Icon, Download04Icon, LinkSquare02Icon } from '@hugeicons/core-free-icons'
import { SidePanel } from '@/components/layout/SidePanel'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import type { SensorVersion } from '@/mocks/settings/sensors'

/**
 * Figma: "Installation guide" side panel (87:6628). Title "<Sensor> · <version>", link to the guide file,
 * the guide text, footer Download + Copy.
 */
export function InstallationGuidePanel({ sensorLabel, version, onClose }: { sensorLabel: string; version: SensorVersion; onClose: () => void }) {
  const toast = useToast()
  return (
    <SidePanel
      title={`${sensorLabel} · ${version.version}`}
      subtitle={
        <a href={version.guideUrl || '#'} onClick={(e) => !version.guideUrl && e.preventDefault()} className="inline-flex items-center gap-2 hover:underline">
          Installation guide <Icon icon={LinkSquare02Icon} size={16} />
        </a>
      }
      onClose={onClose}
      footer={
        <div className="flex w-full gap-3 [&>*]:flex-1">
          <Button
            variant="secondary"
            size="lg"
            className="!border-line-focus"
            leftIcon={<Icon icon={Download04Icon} size={20} />}
            onClick={() => toast({ tone: 'success', title: 'Download started', body: version.guideFile?.name ?? `${sensorLabel} installation guide.pdf` })}
          >
            Download
          </Button>
          <Button
            size="lg"
            leftIcon={<Icon icon={Copy01Icon} size={20} />}
            onClick={() => {
              navigator.clipboard?.writeText(version.guide).catch(() => {})
              toast({ tone: 'success', title: 'Installation guide copied' })
            }}
          >
            Copy
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5 border-t border-line pt-5 text-sm leading-relaxed text-fg-secondary">
        {version.guide ? version.guide.split('\n\n').map((p, i) => <p key={i}>{p}</p>) : <p className="text-fg-muted">No installation guide text was added for this version.</p>}
      </div>
    </SidePanel>
  )
}
