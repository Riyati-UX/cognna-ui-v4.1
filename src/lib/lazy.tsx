import { lazy, Suspense, type ComponentType } from 'react'

/** Skeleton shown while a route's code loads (the main navigation stays in place). */
function RouteFallback() {
  return (
    <div className="flex flex-col gap-[30px]" aria-busy="true" aria-label="Loading page">
      <div className="skeleton h-6 w-64 rounded-sm" />
      <div className="skeleton h-40 w-full rounded-[20px]" />
      <div className="skeleton h-96 w-full rounded-[20px]" />
    </div>
  )
}

/** Code-split a named export: `const Page = lazyNamed(() => import('./Page'), 'Page')`. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyNamed<M extends Record<string, ComponentType<any>>, K extends keyof M & string>(load: () => Promise<M>, name: K) {
  const C = lazy(() => load().then((m) => ({ default: m[name] as ComponentType<Record<string, unknown>> })))
  function LazyRoute(props: Record<string, unknown>) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <C {...props} />
      </Suspense>
    )
  }
  LazyRoute.displayName = `Lazy(${name})`
  return LazyRoute
}
