/**
 * Grillme — Host half.
 *
 * Registers the `SKILL.md` sitting next to this file as a runtime skill in the
 * global `skills` layer, so every agent preset and every session can invoke it
 * without dropping files into `~/.dsh/skills`.
 *
 * The skill file stays the single source of truth: the repository can still be
 * cloned straight into `~/.dsh/skills/grillme`, and this plugin reads the exact
 * same bytes.
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-skill-grillme'
export const inject = ['skills']

const ROOT = dirname(fileURLToPath(import.meta.url))
const SKILL_FILE = join(ROOT, 'SKILL.md')
const FRONTMATTER = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/

/** Parse the flat `key: value` frontmatter a DSH skill file uses. */
function parseFrontmatter(text) {
  const match = FRONTMATTER.exec(text)
  if (match === null) throw new Error(`${SKILL_FILE} has no --- frontmatter block`)

  const data = {}
  for (const line of match[1].split(/\r?\n/)) {
    const entry = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line)
    if (entry === null) continue
    let value = entry[2].trim()
    const quoted = value.length >= 2
      && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))
    if (quoted) value = value.slice(1, -1)
    data[entry[1]] = value
  }
  return { data, body: match[2] }
}

export function apply(ctx) {
  const { data, body } = parseFrontmatter(readFileSync(SKILL_FILE, 'utf8'))
  const skillName = data.name ?? 'grillme'

  ctx.effect(() => ctx.skills.register({
    name: skillName,
    description: data.description ?? 'Socratic deep-interview skill: one question at a time.',
    ...(data.whenToUse === undefined ? {} : { whenToUse: data.whenToUse }),
    content: body.trim() + '\n',
    source: 'runtime',
    provider: 'grillme',
    resourceBase: { kind: 'directory', path: ROOT },
  }))
}
