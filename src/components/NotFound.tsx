import { Link } from '@tanstack/react-router'
import { PRIMARY } from './editors/fieldStyles'

/** An address no route answers. */
export function NotFound() {
  return (
    <main className="bg-canvas text-text-primary flex h-full flex-col items-center justify-center gap-4">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Link to="/dashboard" className={PRIMARY}>
        Open the dashboard
      </Link>
    </main>
  )
}
