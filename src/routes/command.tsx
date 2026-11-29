import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { editorRoute } from './commands'
import { loadRegistries } from '../data/loadGenerated'
import { loadCatalogue } from '../data/catalogue'
import { findVersion } from '../data/versions'
import { useSavedCommandsStore } from '../stores/useSavedCommandsStore'
import { useVersionStore } from '../stores/useVersionStore'

export const commandRoute = createRoute({
  getParentRoute: () => editorRoute,
  // One route for every command, rather than a file each. A page per command would
  // reintroduce exactly the per-command cost docs/architecture.md § The constraint
  // rules out — commands reach the UI as definitions resolved here.
  //
  // A child of the editor route, so its full path is still `/c/$commandId` while the
  // navbar above it stays mounted across every selection.
  path: '$commandId',
  /**
   * `?saved=<id>` names the saved command being edited.
   *
   * The id, not the tree. Putting the tree in the URL is a different feature with a
   * different mechanism (#43, permalinks) — this one says "you are editing that
   * record", which is what makes a reload resume it and every later save update it
   * rather than mint a second copy under a new id.
   */
  validateSearch: (search: Record<string, unknown>): { saved?: string } => ({
    saved: typeof search.saved === 'string' ? search.saved : undefined,
  }),
  // The version is a dependency so a match loaded for one version is never served for
  // another. It is read from the store, which `VersionPicker` follows with
  // `router.invalidate()` so the deps are read again.
  loaderDeps: ({ search }) => ({
    saved: search.saved,
    version: useVersionStore.getState().active.id,
  }),
  // Fetched by the route rather than imported by the component, so neither
  // commands.json nor registries.json reaches the entry chunk. TanStack Router awaits
  // this before rendering, so the component never sees half-loaded data.
  loader: async ({ params, deps }) => {
    // From the deps rather than the store again, so the data always matches the match id.
    const version = findVersion(deps.version) ?? useVersionStore.getState().active
    const [catalogue, registries] = await Promise.all([
      loadCatalogue(version),
      loadRegistries(version),
      // Awaited here rather than left to an effect so the editor's first paint already
      // has the saved tree in hand. Reading it afterwards would render the empty
      // command for one frame, and a resumed command flashing blank looks exactly like
      // one that failed to load.
      deps.saved === undefined ? undefined : useSavedCommandsStore.getState().load(),
    ])
    // The whole map travels on, not just the one definition: `/execute … run` embeds
    // any other command, so the picker needs the list and the serializer needs to
    // resolve what it picks. The map is already in hand — finding this definition
    // required loading it — so this costs a reference, not a fetch.
    //
    // `definition` is undefined for a command this version does not have: the editor then
    // says which versions do, rather than the route failing.
    return { definition: catalogue[params.commandId], catalogue, registries, version }
  },
  /**
   * The editor, fetched on first use rather than carried by every page load.
   *
   * Everything below it (the workbench, the renderer, every argument editor, the
   * serializer and the WorldEdit evaluator) is only ever reached from here, so one
   * boundary moves all of it out of the entry chunk. The dashboard is what a session
   * opens on, and it has never needed any of it.
   *
   * The overlay and the navbar stay eager in `EditorShell`, so the panel still grows
   * out of the tile that opened it. TanStack Router starts this import alongside the
   * loader above and renders the match only when both have settled, so the component
   * is in hand for the first paint exactly as it was when it was imported statically:
   * the loader's registries fetch is already the longer wait.
   */
  component: lazyRouteComponent(() => import('../components/CommandEditor'), 'CommandEditor'),
})
