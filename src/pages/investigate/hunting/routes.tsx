import { Route, Routes } from 'react-router-dom'
import { PlaceholderPage } from '@/pages/PlaceholderPage'
import { HuntBuilderRoutes } from './builder/routes'

/** Stub — replaced by the Hunting build. `new/*` belongs to the hunt builder (add / start / schedule / publish). */
export function HuntingRoutes() {
  return (
    <Routes>
      <Route path="new/*" element={<HuntBuilderRoutes />} />
      <Route path="*" element={<PlaceholderPage title="Hunting" />} />
    </Routes>
  )
}
