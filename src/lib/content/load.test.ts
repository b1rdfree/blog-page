import { describe, expect, it } from 'vitest'
import { loadArticle } from './load'
import { getArticleMeta } from './meta'
import type { ArticleMeta } from './types'

describe('文章按需加载', () => {
  it('真实 Markdown 去除 frontmatter，真实 JSON 保留结构化正文并缓存', async () => {
    const markdown = await loadArticle(getArticleMeta('code', 'git-cheatsheet')!)
    expect(markdown?.displayType).toBe('md')
    if (markdown?.displayType === 'md') expect(markdown.content).not.toContain('displayType:')
    const meta = getArticleMeta('travel', 'packing-list')!
    const html = await loadArticle(meta)
    expect(html?.displayType).toBe('html')
    if (html?.displayType === 'html') expect(html.sections.length).toBeGreaterThan(0)
    expect(await loadArticle(meta)).toBe(html)
  })

  it('缺失文件返回 null，未知展示类型报错', async () => {
    const meta = getArticleMeta('code', 'git-cheatsheet')!
    expect(await loadArticle({ ...meta, slug: 'missing' })).toBeNull()
    await expect(loadArticle({ ...meta, displayType: 'pdf' } as unknown as ArticleMeta)).rejects.toThrow('不支持')
  })
})
