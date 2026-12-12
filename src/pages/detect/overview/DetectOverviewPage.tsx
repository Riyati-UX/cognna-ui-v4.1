import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { moduleById } from '@/lib/modules'
import { withFlags } from '@/lib/url'
import { presetRanges } from '@/mocks/detect/overviewData'
import { DetectDateFilter, defaultRange } from '@/patterns/detect/DetectDateFilter'
import {
  HostTypeCard,
  IntelFeedCard,
  MitreCard,
  ObservedThreatsCard,
  OpenClosedCard,
  RelevantThreatsCard,
  SeverityCard,
  ThreatMapCard,
  TopCriticalThreats,
  TrendCard,
} from '@/patterns/detect/OverviewWidgets'

/**
 * Figma: "[1]. Detect / Overview — DS v4" (313:3384) on "Pattern / Detect / Overview";
 * states [1.1] Loading (313:6231), [1.2] Empty (313:8859); date menu [2] (313:9263) and
 * custom range [2.1] (313:10357). The date applies to every widget; each widget loads, empties
 * and retries on its own. Widgets link through to the filtered threats list.
 *
 * Review flags:
 *   ?state=loading|empty|error   every widget
 *   ?range=today|24h|7d|30d      initial date range
 *   ?delay=2000                  slower network
 */
export function DetectOverviewPage() {
  const home = moduleById('home')
  const detect = moduleById('detect')
  const [sp, setSp] = useSearchParams()
  const [range, setRangeState] = useState(() => presetRanges.find((r) => r.id === sp.get('range')) ?? defaultRange)
  // Keep the preset in the URL so Back from the threats list restores it (custom ranges stay in memory).
  const setRange = (r: typeof range) => {
    setRangeState(r)
    setSp(
      (p) => {
        const n = new URLSearchParams(p)
        if (r.id === 'custom' || r.id === defaultRange.id) n.delete('range')
        else n.set('range', r.id)
        return n
      },
      { replace: true },
    )
  }

  return (
    <div className="flex flex-col gap-[30px]">
      <Breadcrumb items={[{ label: home.label, to: withFlags(home.to) }, { label: detect.label, to: withFlags(detect.to) }, { label: 'Overview' }]} />
      <div className="flex justify-end">
        <DetectDateFilter value={range} onChange={setRange} />
      </div>
      <div className="grid grid-cols-3 gap-[30px] [&>*]:min-h-[362px]">
        <ObservedThreatsCard range={range} />
        <SeverityCard range={range} />
        <TrendCard range={range} />
        <OpenClosedCard range={range} />
        <HostTypeCard range={range} />
        <MitreCard range={range} />
      </div>
      <div className="grid grid-cols-[1fr_545px] gap-[30px]">
        <ThreatMapCard range={range} />
        <RelevantThreatsCard />
      </div>
      <div className="grid grid-cols-[1fr_545px] items-start gap-[30px]">
        <TopCriticalThreats range={range} />
        <IntelFeedCard />
      </div>
    </div>
  )
}
