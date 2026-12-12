import { useCallback } from 'react'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/mocks/api'
import type { Asset, AssetPatch } from '@/mocks/discover/assets'

/**
 * Inline edits with optimistic update: `onChanged` receives the patched assets immediately,
 * the saved ones on success and the previous ones when the save fails (?save=error), plus a toast.
 */
export function useAssetUpdate(onChanged: (assets: Asset[]) => void) {
  const toast = useToast()
  return useCallback(
    async (assets: Asset[], patch: AssetPatch, done: { title: string; body?: string }) => {
      const prev = assets.map((a) => ({ ...a }))
      onChanged(assets.map((a) => ({ ...a, ...patch })))
      try {
        const saved = await api.assets.update(
          assets.map((a) => a.id),
          patch,
        )
        onChanged(saved)
        toast({ tone: 'success', ...done })
        return true
      } catch (e) {
        onChanged(prev)
        toast({ tone: 'error', title: 'Couldn’t save the change', body: (e as Error).message })
        return false
      }
    },
    [onChanged, toast],
  )
}
