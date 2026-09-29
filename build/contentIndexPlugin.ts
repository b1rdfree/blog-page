import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'
import type { ArticleMeta } from '../src/lib/content/types.ts'
import { parseMarkdown, validateDataset } from '../src/lib/content/parse.ts'

const VIRTUAL_ID = 'virtual:content-index'
const RESOLVED_ID = '\0' + VIRTUAL_ID

/** 扫描所有栏目中的两类文章，只输出元数据；类型错误和重名路由在构建期报错。 */
export function scanContent(contentRoot: string): ArticleMeta[] {
  if (!fs.existsSync(contentRoot)) return []
  const entries: ArticleMeta[] = []
  const keys = new Set<string>()
  for (const directory of fs.readdirSync(contentRoot, { withFileTypes: true })) {
    if (!directory.isDirectory()) continue
    const section = directory.name
    for (const file of fs.readdirSync(path.join(contentRoot, section))) {
      if (!/\.(md|json)$/.test(file)) continue
      const slug = file.replace(/\.(md|json)$/, '')
      const key = `${section}/${slug}`
      try {
        if (keys.has(key)) throw new Error('同一栏目不能出现同名 md/json 文章')
        const raw = fs.readFileSync(path.join(contentRoot, section, file), 'utf8')
        let entry: ArticleMeta
        if (file.endsWith('.md')) {
          const { data, body } = parseMarkdown(raw)
          if (data.displayType !== 'md') throw new Error('Markdown 必须声明 displayType: md')
          const heading = /^#\s+(.+)$/m.exec(body)?.[1]?.trim()
          const paragraph = body.split(/\r?\n/).find((line) => line.trim() && !/^(#|```)/.test(line.trim()))
          entry = {
            section, slug, displayType: 'md',
            title: typeof data.title === 'string' ? data.title : heading ?? slug,
            summary: typeof data.summary === 'string' ? data.summary : paragraph?.trim().slice(0, 80) ?? '',
            date: typeof data.date === 'string' ? data.date : '',
            tags: Array.isArray(data.tags) ? data.tags.filter((v): v is string => typeof v === 'string') : [],
            order: typeof data.order === 'number' ? data.order : 999,
            chips: [], filters: {},
            group: typeof data.group === 'string' ? data.group : undefined,
          }
        } else {
          const data: unknown = JSON.parse(raw)
          validateDataset(data)
          const { title, summary, tags, order, chips, filters, updated, group } = data.meta
          entry = {
            section, slug, displayType: data.displayType,
            title, summary, tags, order, chips, filters, date: updated,
            group: typeof group === 'string' ? group : undefined,
          }
        }
        entries.push(entry)
        keys.add(key)
      } catch (error) {
        throw new Error(`[content-index] ${section}/${file}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  }
  return entries
}

export function contentIndexPlugin(contentRoot: string): Plugin {
  return {
    name: 'content-index',
    resolveId: (id) => id === VIRTUAL_ID ? RESOLVED_ID : null,
    load(id) {
      if (id === RESOLVED_ID) return `export const contentIndex = ${JSON.stringify(scanContent(contentRoot))}`
    },
    configureServer(server) {
      const invalidate = (file: string) => {
        const relative = path.relative(contentRoot, file)
        if (relative.startsWith('..') || path.isAbsolute(relative) || !/\.(md|json)$/.test(file)) return
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.add(contentRoot)
      for (const event of ['add', 'change', 'unlink'] as const) server.watcher.on(event, invalidate)
    },
  }
}
