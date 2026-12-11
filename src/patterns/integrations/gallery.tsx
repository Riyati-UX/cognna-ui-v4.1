import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { catalog, seedConnectionList, seedRequests } from '@/mocks/settings/integrationsData'
import { ConnectionsTable } from './ConnectionsTable'
import { ConnectPanel } from './ConnectPanel'
import {
  ActivationRequestModal,
  RemoveRequestModal,
  RevokeConnectionModal,
} from './IntegrationDialogs'
import { IntegrationItem, IntegrationItemSkeleton } from './IntegrationItem'
import { IntegrationInAppNotifications } from './emails'

/** Pattern gallery for /patterns — every Integrations pattern variant. */
const noop = () => {}
const wait = () => new Promise<void>((r) => setTimeout(r, 900))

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

export function IntegrationsGallery() {
  const [open, setOpen] = useState<
    null | 'connect' | 'edit' | 'activate' | 'request' | 'revoke' | 'remove'
  >(null)
  const [expanded, setExpanded] = useState(true)
  const self = catalog[0]
  const managed = catalog[1]
  const waf = catalog.find((c) => c.id === 'aws-waf-logs')!
  const conns = seedConnectionList.filter((c) => c.integrationId === waf.id)
  return (
    <div className="flex flex-col gap-6">
      <S title="Integrations / Integration item" node="134:11572">
        <ul className="overflow-hidden rounded-[20px] border border-line-brand">
          <IntegrationItem variant="catalog" integration={self} onConnect={noop} />
          <IntegrationItem variant="catalog" integration={managed} onConnect={noop} />
          <IntegrationItem
            variant="connected"
            integration={managed}
            count={3}
            expanded={false}
            onToggle={noop}
            onNewConnection={noop}
          />
          <IntegrationItem
            variant="requested"
            integration={catalog.find((c) => c.id === seedRequests[0].integrationId)!}
            requestedOn={seedRequests[0].requestedOn}
            onRemove={noop}
          />
          <IntegrationItemSkeleton />
        </ul>
      </S>
      <S title="Integrations / Connections table (expanded Connected app)" node="134:7008">
        <ul className="overflow-hidden rounded-[20px] border border-line-brand">
          <IntegrationItem
            variant="connected"
            integration={waf}
            count={conns.length}
            expanded={expanded}
            onToggle={() => setExpanded((e) => !e)}
            onNewConnection={() => setOpen('connect')}
          >
            <ConnectionsTable
              rows={conns}
              onEdit={() => setOpen('edit')}
              onRevoke={() => setOpen('revoke')}
            />
          </IntegrationItem>
        </ul>
      </S>
      <S
        title="Integrations / Connect panel · modals"
        node="136:11509 · 136:12553 · 136:12805 · 136:12910 · 136:12980"
      >
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setOpen('connect')}>Connect panel</Button>
          <Button variant="secondary" onClick={() => setOpen('edit')}>
            Edit connection
          </Button>
          <Button variant="secondary" onClick={() => setOpen('activate')}>
            Activation (Self-Service)
          </Button>
          <Button variant="secondary" onClick={() => setOpen('request')}>
            Activation (managed)
          </Button>
          <Button variant="secondary" onClick={() => setOpen('revoke')}>
            Revoke
          </Button>
          <Button variant="secondary" onClick={() => setOpen('remove')}>
            Remove request
          </Button>
        </div>
      </S>
      <S title="Integrations / In-app notifications" node="137:13180">
        <IntegrationInAppNotifications />
      </S>
      {open === 'connect' && (
        <ConnectPanel
          integration={waf}
          onClose={() => setOpen(null)}
          onSubmit={async () => (await wait(), setOpen(null))}
        />
      )}
      {open === 'edit' && (
        <ConnectPanel
          integration={waf}
          connection={conns[0]}
          onClose={() => setOpen(null)}
          onSubmit={async () => (await wait(), setOpen(null))}
          onRevoke={() => setOpen('revoke')}
        />
      )}
      {(open === 'activate' || open === 'request') && (
        <ActivationRequestModal
          integration={open === 'activate' ? self : managed}
          onClose={() => setOpen(null)}
          onConfirm={async () => (await wait(), setOpen(null))}
        />
      )}
      {open === 'revoke' && (
        <RevokeConnectionModal
          name={conns[0].name}
          onClose={() => setOpen(null)}
          onConfirm={async () => (await wait(), setOpen(null))}
        />
      )}
      {open === 'remove' && (
        <RemoveRequestModal
          name={managed.name}
          onClose={() => setOpen(null)}
          onConfirm={async () => (await wait(), setOpen(null))}
        />
      )}
    </div>
  )
}
