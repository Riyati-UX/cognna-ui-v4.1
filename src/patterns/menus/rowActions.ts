import {
  Add01Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Delete02Icon,
  Download04Icon,
  Edit02Icon,
  FlashIcon,
  FlashOffIcon,
  MailSend01Icon,
  Upload04Icon,
  UserBlock01Icon,
  UserSwitchIcon,
} from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@/components/ui/Icon'

/**
 * Figma: "Pattern / Menus / Row actions" (46:31590).
 * Overlay / Surface + Drop list / Item. One variant per record type + status; destructive items in red.
 * Anchor under the row/card "More / ⋯" trigger, no scrim.
 */
export type RowActionsVariant =
  | 'Organization'
  | 'User · Active'
  | 'User · Invited'
  | 'User · Inactive'
  | 'User · Owner'
  | 'Integration · Active'
  | 'Integration · Inactive'
  | 'Integration · Requested'
  | 'Offer · Active'
  | 'Offer · Requested'
  | 'Offer · Inactive / Completed'
  | 'Sensor version · Inactive'
  | 'Sensor version · Active'

export interface RowAction {
  id: string
  label: string
  icon: IconSvgElement
  destructive?: boolean
}

const A = {
  edit: { id: 'edit', label: 'Edit', icon: Edit02Icon },
  delete: { id: 'delete', label: 'Delete', icon: Delete02Icon, destructive: true },
  suspend: { id: 'suspend', label: 'Suspend', icon: UserBlock01Icon },
  resendInvite: { id: 'resend-invite', label: 'Resend invite', icon: MailSend01Icon },
  cancelInvite: { id: 'cancel-invite', label: 'Cancel invite', icon: CancelCircleIcon },
  activateUser: { id: 'activate', label: 'Activate', icon: CheckmarkCircle02Icon },
  activate: { id: 'activate', label: 'Activate', icon: FlashIcon },
  deactivate: { id: 'deactivate', label: 'Deactivate', icon: FlashOffIcon, destructive: true },
  cancelRequest: {
    id: 'cancel-request',
    label: 'Cancel request',
    icon: CancelCircleIcon,
    destructive: true,
  },
  reject: { id: 'reject', label: 'Reject', icon: CancelCircleIcon, destructive: true },
  newVersion: { id: 'new-version', label: 'New version', icon: Add01Icon },
  uploadFile: { id: 'upload-file', label: 'Upload file', icon: Upload04Icon },
  markComplete: { id: 'mark-complete', label: 'Mark as complete', icon: CheckmarkCircle02Icon },
  download: { id: 'download', label: 'Download', icon: Download04Icon },
  markDefault: { id: 'mark-default', label: 'Mark as Default', icon: CheckmarkCircle02Icon },
  transferOwnership: {
    id: 'transfer-ownership',
    label: 'Transfer ownership',
    icon: UserSwitchIcon,
  },
} satisfies Record<string, RowAction>

export const rowActions: Record<RowActionsVariant, { width: 200 | 220; actions: RowAction[] }> = {
  Organization: { width: 200, actions: [A.edit, A.delete] },
  'User · Active': { width: 200, actions: [A.suspend, A.delete] },
  'User · Invited': { width: 200, actions: [A.resendInvite, A.cancelInvite, A.delete] },
  'User · Inactive': { width: 200, actions: [A.activateUser, A.delete] },
  'User · Owner': { width: 220, actions: [A.suspend, A.transferOwnership, A.delete] },
  'Integration · Active': { width: 200, actions: [A.deactivate] },
  'Integration · Inactive': { width: 200, actions: [A.activate] },
  'Integration · Requested': { width: 200, actions: [A.activate, A.cancelRequest] },
  'Offer · Active': {
    width: 220,
    actions: [A.newVersion, A.uploadFile, A.markComplete, A.download, A.deactivate],
  },
  'Offer · Requested': { width: 220, actions: [A.activate, A.reject] },
  'Offer · Inactive / Completed': { width: 220, actions: [A.download] },
  'Sensor version · Inactive': { width: 220, actions: [A.activate, A.markDefault, A.delete] },
  'Sensor version · Active': { width: 220, actions: [A.markDefault, A.deactivate, A.delete] },
}
