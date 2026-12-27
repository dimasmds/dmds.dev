import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

const FOLDER = new URL('../public/room/', import.meta.url).pathname

/**
 * Everything the room loads (model, light, music, pictures) is in public/room. When built, it goes to
 * /room/<what is in it>/: a new address when anything changes, so that browsers may keep it for good (public/_headers).
 */
export function roomFiles(): Plugin {
  let at = '/room/'
  return {
    name: 'room-files',
    config(_, { command, isPreview }) {
      if (command === 'build' && !isPreview) {
        const hash = createHash('sha256')
        for (const file of readdirSync(FOLDER, { recursive: true, withFileTypes: true }).filter((it) => it.isFile()).map((it) => join(it.parentPath, it.name)).sort()) hash.update(file.slice(FOLDER.length)).update(readFileSync(file))
        at = `/room/${hash.digest('hex').slice(0, 10)}/`
      }
      return { define: { __ROOM__: JSON.stringify(at) } }
    },
    transformIndexHtml: { order: 'post', handler: (html) => html.replaceAll('"/room/', `"${at}`) },
    writeBundle({ dir }) {
      const from = join(dir!, 'room')
      if (at === '/room/' || existsSync(join(dir!, at))) return
      renameSync(from, `${from}.new`)
      mkdirSync(from)
      renameSync(`${from}.new`, join(dir!, at))
    },
  }
}
