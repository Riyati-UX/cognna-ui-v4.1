/**
 * Figma: "Pattern / Users / Table" — users table with all user flows (add, edit, suspend/deactivate,
 * activate, delete, resend / cancel invite, transfer ownership, user limit). Shared by Settings ›
 * Manage Users and View Organization › Users. Owned by the Manage Users build.
 * orgId: scope to one organization (View Organization); omit for Manage Users.
 */
export function UsersTable(props: { orgId?: string; orgName?: string }) {
  return <p className="text-sm text-fg-muted">Users table {props.orgName ?? ''} is being built.</p>
}
