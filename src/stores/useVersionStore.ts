import { create } from 'zustand'
import { DEFAULT_VERSION_ID, findVersion, type VersionDefinition } from '../data/versions'
import { readVersion, writeVersion } from '../storage/preferences'

interface VersionState {
  /**
   * The version the editor builds commands for.
   *
   * Read by the route loaders, which is why it is a store and not component state: a
   * loader runs outside React. A change only reaches them through `router.invalidate()`,
   * which `VersionPicker` calls after `choose`.
   */
  active: VersionDefinition
  /** Make `id` the active version and remember it. An id this build does not know is ignored. */
  choose: (id: string) => void
}

function initial(): VersionDefinition {
  const stored = readVersion()
  return (stored === null ? undefined : findVersion(stored)) ?? findVersion(DEFAULT_VERSION_ID)!
}

export const useVersionStore = create<VersionState>((set, get) => ({
  active: initial(),
  choose: (id) => {
    const version = findVersion(id)
    if (!version || version.id === get().active.id) return
    writeVersion(version.id)
    set({ active: version })
  },
}))
