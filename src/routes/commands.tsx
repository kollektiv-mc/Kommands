import { createRoute } from '@tanstack/react-router'
import { dashboardRoute } from './dashboard'
import { EditorShell } from '../components/EditorShell'
import { loadCommandIndex } from '../data/loadGenerated'

/**
 * The editor, as a layout route.
 *
 * A parent rather than a sibling of `/c/$commandId`, so the navbar it renders is
 * mounted once for the whole subtree — see `EditorShell` for what that fixes.
 *
 * It loads the cross-version command index and nothing else. The navbar needs labels,
 * aliases, dialects and which versions have each command, and the index holds exactly
 * that for every version at once, so the list does not reload when the version changes.
 * Skeletons and registries are what an editor needs, and the child route loads them for
 * the active version, so arriving at `/c` never pays for the 1.2 MB an editor would.
 */
export const editorRoute = createRoute({
  getParentRoute: () => dashboardRoute,
  path: '/c',
  loader: () => loadCommandIndex(),
  component: EditorShell,
})

/**
 * The editor with nothing selected — where "new command" lands.
 *
 * A route rather than a redirect into some arbitrary default command. Picking one for
 * the user would be a claim that it is the place to start, and there is no such
 * command: the catalogue is eighty-odd peers.
 */
export const editorIndexRoute = createRoute({
  getParentRoute: () => editorRoute,
  path: '/',
  // The sheet shows the list itself here (`EditorLayout`), so the route adds nothing.
  component: () => null,
})
