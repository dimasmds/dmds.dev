import { readdirSync } from 'node:fs'

/** The markdown files in a folder of content/, without the ending. Those that start with _ are drafts. */
export const filesIn = (folder: string) => readdirSync(folder).filter((name) => /^[^_].*\.md$/.test(name)).map((name) => name.slice(0, -3))

/** What a file says about itself between two lines of ---, and the text below that. `wrong` makes the message that stops the build. */
export function frontMatter(source: string, keys: string[], needed: string[], wrong: (what: string) => Error) {
  const [, head, body] = /^---\n(.*?)\n---\n(.*)$/s.exec(source) ?? []
  if (!body) throw wrong(`starts with its ${needed.join(' and ')} between two lines of ---`)
  const about: Record<string, string> = {}
  for (const line of head.split('\n').filter(Boolean)) {
    const [, key, value] = /^(\w+): *(.+)$/.exec(line) ?? []
    if (!keys.includes(key)) throw wrong(`"${line}" is not one of ${keys.join(', ')}`)
    about[key] = value.trim()
  }
  for (const key of needed) if (!about[key]) throw wrong(`needs a ${key}`)
  return { about, body }
}
