/**
 * Edit Organization (Super User) › Sensors — enable / disable sensors per organization with the
 * token / upload / secret modals. Owned by the View Organization tabs build; rendered by Edit Organization.
 */
export function OrgSensorsSection(props: { orgId: string }) {
  return <p className="text-sm text-fg-muted">Sensors for {props.orgId} are being built.</p>
}
