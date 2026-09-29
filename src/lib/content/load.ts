import type { ArticleContent, ArticleMeta } from './types'
import { getArticleMeta } from './meta'
import { parseMarkdown, validateDataset } from './parse'

const markdownLoaders = import.meta.glob<string>('../../content/*/*.md', { query: '?raw', import: 'default' })
const htmlLoaders = import.meta.glob<unknown>('../../content/*/*.json', { import: 'default' })
const cache = new Map<string, ArticleContent>()

export async function loadArticle(meta: ArticleMeta): Promise<ArticleContent | null> {
  const key = `${meta.section}/${meta.slug}/${meta.displayType}`
  const cached = cache.get(key)
  if (cached) return cached

  let content: ArticleContent
  if (meta.displayType === 'md') {
    const load = markdownLoaders[`../../content/${meta.section}/${meta.slug}.md`]
    if (!load) return null
    const parsed = parseMarkdown(await load())
    if (parsed.data.displayType !== 'md') throw new Error('Markdown 数据必须声明 displayType: md')
    content = { displayType: 'md', content: parsed.body }
  } else if (meta.displayType === 'html') {
    const load = htmlLoaders[`../../content/${meta.section}/${meta.slug}.json`]
    if (!load) return null
    const data = await load()
    validateDataset(data)
    content = data
  } else {
    throw new Error('不支持的展示类型')
  }
  cache.set(key, content)
  return content
}

export function prefetchArticle(section: string, slug: string): void {
  const meta = getArticleMeta(section, slug)
  if (meta) void loadArticle(meta).catch(() => { /* 点击时由容灾 UI 提供重试 */ })
}
