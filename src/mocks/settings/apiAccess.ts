/** Fake API for this settings area — spread into `api` (mocks/api.ts). Add methods here. */
import { respond } from '../respond'

export const apiAccessApi = {
  /** placeholder so the module is used; replace with real methods */
  _ping: () => respond(true, true),
}
