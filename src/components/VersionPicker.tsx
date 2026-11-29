import { useRouter } from '@tanstack/react-router'
import { VERSIONS } from '../data/versions'
import { useVersionStore } from '../stores/useVersionStore'
import { Listbox } from './ui/Listbox'

const OPTIONS = VERSIONS.map((v) => ({ value: v.id, label: v.id }))

/**
 * The Minecraft version the editor builds for, in the editor's header.
 *
 * Choosing one invalidates the router, because the editor's loader reads the version
 * from the store and nothing else tells it the version moved.
 */
export function VersionPicker() {
  const active = useVersionStore((s) => s.active.id)
  const choose = useVersionStore((s) => s.choose)
  const router = useRouter()
  return (
    <Listbox
      bare
      value={active}
      options={OPTIONS}
      aria-label="Minecraft version"
      onChange={(id) => {
        choose(id)
        void router.invalidate()
      }}
    />
  )
}
