import type { ReactNode } from 'react'
import { CommandNav } from './CommandNav'
import type { CommandIndex } from '../data/loadGenerated'

/**
 * What the sheet holds: the chosen command, or, before one is chosen, the list to
 * choose it from.
 *
 * The list used to run down the side of every command, which kept a column of the
 * panel for something used once per visit. It now lives behind the command's name in
 * the header (`CommandSwitcher`), and is the whole sheet only on `/c`, where choosing
 * is the one thing to do.
 */
export function EditorLayout({
  commands,
  activeId,
  children,
}: {
  commands: CommandIndex
  activeId?: string
  children: ReactNode
}) {
  if (activeId === undefined) {
    return (
      <div className="editor-list p-2">
        <CommandNav commands={commands} focusFilter fill />
      </div>
    )
  }
  return <div className="px-4 pt-2 pb-4">{children}</div>
}
