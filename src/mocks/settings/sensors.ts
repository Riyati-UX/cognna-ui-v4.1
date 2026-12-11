/**
 * Fake API for Settings › Manage Sensors (`api.sensors`). Data in ./sensorsData.
 * Flags: ?state=loading|empty|error (reads) · ?sensorSave=error (add / edit sensor fails)
 *        ?sensorAction=error (activate / deactivate / default / delete fails)
 */
import { mutate, respond } from '../respond'
import { sensorTypes, sensorVersions, type SensorTypeId, type SensorVersion } from './sensorsData'

export type { InstallItem, InstallSection, InstallTypeId, SensorType, SensorTypeId, SensorVersion } from './sensorsData'

export type SensorVersionInput = Omit<SensorVersion, 'id' | 'status' | 'isDefault' | 'createdAt'>

const list = (t: SensorTypeId) => sensorVersions[t]
const find = (t: SensorTypeId, id: string) => {
  const v = list(t).find((x) => x.id === id)
  if (!v) throw new Error('This version no longer exists.')
  return v
}
/** Keep one default per install type. */
function setDefault(t: SensorTypeId, id: string) {
  const v = find(t, id)
  list(t).forEach((x) => x.installType === v.installType && (x.isDefault = x.id === id))
  v.status = 'active'
}

export const sensorsApi = {
  /** Tabs + per-type install content (MSSP / client view). */
  getTypes: () => respond(sensorTypes, sensorTypes),
  /** Super user: versions of one sensor type (all install types). */
  getVersions: (type: SensorTypeId) => respond(list(type), []),
  /** Default (active) version of a type — MSSP / client "Installation guide". */
  getDefaultVersion: (type: SensorTypeId) => respond(list(type).find((v) => v.isDefault) ?? null, null),

  /** Version must be unique per sensor type (case-insensitive). */
  isVersionTaken: (type: SensorTypeId, version: string, exceptId?: string) =>
    list(type).some((v) => v.id !== exceptId && v.version.trim().toLowerCase() === version.trim().toLowerCase()),

  addVersion: (type: SensorTypeId, input: SensorVersionInput) =>
    mutate(() => {
      if (sensorsApi.isVersionTaken(type, input.version)) throw new Error(`Version ${input.version} already exists.`)
      const first = !list(type).some((v) => v.installType === input.installType)
      const v: SensorVersion = {
        ...input,
        id: `${type}-${Date.now()}`,
        status: 'active',
        isDefault: first,
        createdAt: new Date().toISOString(),
      }
      list(type).unshift(v)
      return v
    }, 'sensorSave'),

  updateVersion: (type: SensorTypeId, id: string, input: SensorVersionInput) =>
    mutate(() => Object.assign(find(type, id), input), 'sensorSave'),

  activate: (type: SensorTypeId, id: string) => mutate(() => ((find(type, id).status = 'active'), list(type)), 'sensorAction'),

  markDefault: (type: SensorTypeId, id: string) => mutate(() => (setDefault(type, id), list(type)), 'sensorAction'),

  /** Deactivating the default needs a new default (Figma 87:7296). */
  deactivate: (type: SensorTypeId, id: string, newDefaultId?: string) =>
    mutate(() => {
      if (newDefaultId) setDefault(type, newDefaultId)
      const v = find(type, id)
      v.status = 'inactive'
      v.isDefault = false
      return list(type)
    }, 'sensorAction'),

  /** Deleting the default needs a new default (Figma 87:7489). */
  remove: (type: SensorTypeId, id: string, newDefaultId?: string) =>
    mutate(() => {
      if (newDefaultId) setDefault(type, newDefaultId)
      const i = list(type).findIndex((x) => x.id === id)
      if (i >= 0) list(type).splice(i, 1)
      return list(type)
    }, 'sensorAction'),
}

/** Seeds for the /patterns gallery only (screens read through the methods above). */
export { sensorTypes as sensorTypesSeed, sensorVersions as sensorVersionsSeed } from './sensorsData'
