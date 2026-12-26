import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { BrandMark } from './BrandMark'
import { SITE } from '../../data/home/site'
import '../../styles/site.css'

/** The ground both site pages stand on, scrolling as a page, which the app never does. */
export function SitePage({ children }: { children: ReactNode }) {
  return <div className="site">{children}</div>
}

/**
 * The header: the mark and name on the left; on the right GitHub and Download on the
 * home page, and on the download page, which is the download, Open Dashboard.
 */
export function SiteHeader({ side }: { side: 'github' | 'dashboard' }) {
  return (
    <header className="site-head">
      <Link to="/" className="site-brand">
        <BrandMark />
        Kommands
      </Link>
      {side === 'github' ? (
        <a className="site-link" href={SITE.repository} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
      ) : (
        <Link className="site-link" to="/dashboard">
          Open Dashboard
        </Link>
      )}
      {side === 'github' && (
        <Link className="site-btn site-btn-primary" to="/download">
          Download
        </Link>
      )}
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <a className="site-link" href={SITE.konnekt}>
        Konnekt
      </a>
      <a className="site-link" href={SITE.repository}>
        GitHub
      </a>
      <span>Not affiliated with Mojang or Microsoft</span>
    </footer>
  )
}
