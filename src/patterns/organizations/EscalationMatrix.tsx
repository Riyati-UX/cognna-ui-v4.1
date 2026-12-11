/**
 * Figma: "Pattern / Organizations / Escalation matrix" — contract shared by My Organization (client)
 * and View Organization › Escalation Matrix (MSSP). Owned by the My Organization build.
 */
export function EscalationMatrix(props: { orgId: string; mode: 'edit' | 'readonly' }) {
  return <p className="text-sm text-fg-muted">Escalation matrix ({props.mode}) is being built.</p>
}
