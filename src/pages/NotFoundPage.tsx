import { Link } from 'react-router-dom'
export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center gap-2 py-24 text-center">
      <h1 className="text-2xl font-medium">Page not found</h1>
      <Link to="/" className="text-link hover:underline">
        Back to dashboard
      </Link>
    </div>
  )
}
