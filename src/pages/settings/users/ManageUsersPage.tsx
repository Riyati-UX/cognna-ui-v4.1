import { UsersTable } from '@/patterns/users/UsersTable'

/**
 * Figma: "Settings / Manage Users" — Client (107:10664), MSSP (107:10672), Super User (107:10680);
 * states in sections 111:14999 and 24:8452. Everything lives in the shared UsersTable pattern.
 *
 * Review flags (combine freely):
 *   ?role=super|mssp|client            Organization column for Super User / MSSP only
 *   ?state=loading|empty|error         table states (search / no results / filtered via the UI)
 *   ?f_status=Active,Inactive&f_role=Admin&f_addedBy=Sara%20Aymen   "Filtered" (196:215719)
 *   ?save=error                        every write fails (form error banner, confirm error, error toast)
 *   ?limit=reached                     New User → "User Limit Reached" (107:24420)
 *   ?delay=2000                        slower network (submitting states)
 */
export function ManageUsersPage() {
  return <UsersTable />
}
