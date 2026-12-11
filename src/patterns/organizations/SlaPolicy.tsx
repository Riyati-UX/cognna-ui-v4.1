/**
 * Figma: "Pattern / Organizations / SLA policy" — contract shared by My Organization (client, read-only)
 * and View Organization › SLA Policy (MSSP, editable). Owned by the My Organization build.
 */
export function SlaPolicy(props: { orgId: string; mode: 'edit' | 'readonly' | 'no-access' }) {
  return <p className="text-sm text-fg-muted">SLA policy ({props.mode}) is being built.</p>
}
