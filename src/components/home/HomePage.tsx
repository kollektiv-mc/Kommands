import { Link } from '@tanstack/react-router'
import { Hero } from './Hero'
import { SiteFooter, SiteHeader, SitePage } from './SiteChrome'
import { COMMANDS } from '../../data/home/site'

/**
 * The web build's `/`: the hero, every command as a link into its editor, and the
 * desktop app. docs/home-page.md is the design. A page that scrolls, unlike the app,
 * because it is a page: the dashboard is one click away and never scrolls.
 */
export function HomePage() {
  return (
    <SitePage>
      <div className="site-wrap">
        <SiteHeader side="github" />
        <div className="site-hero">
          <h1 className="site-sr">Kommands, a Minecraft command generator</h1>
          <Hero />
          <div className="site-hero-row">
            <Link className="site-btn" to="/dashboard">
              Open Dashboard
            </Link>
            <p>Command generator for Minecraft 1.21.1 and 1.21.4, and WorldEdit</p>
          </div>
        </div>
        <section aria-labelledby="site-commands">
          <h2 id="site-commands">Commands</h2>
          <ul className="site-commands">
            {COMMANDS.map(({ id, label }) => (
              <li key={id}>
                <Link to="/c/$commandId" params={{ commandId: id }} preload={false}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="site-desktop" aria-labelledby="site-desktop">
          <div>
            <h2 id="site-desktop">Desktop app</h2>
            <p>
              Works offline, keeps your commands in a file, and links them into Konnekt to run on
              your server.
            </p>
          </div>
          <Link className="site-btn" to="/download">
            Download for Windows, macOS or Linux
          </Link>
        </section>
        <SiteFooter />
      </div>
    </SitePage>
  )
}
