// @vitest-environment node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { scanContent } from '../../../build/contentIndexPlugin'

const roots: string[] = []
function fixture(files: Record<string, string>) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'content-index-'))
  roots.push(root)
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(root, file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, content)
  }
  return root
}
afterEach(() => roots.splice(0).forEach((root) => fs.rmSync(root, { recursive: true, force: true })))

const md = '---\ndisplayType: md\ntitle: Markdown 文章\nsummary: 简介\norder: 2\ntags: [指南, 测试]\n---\n# 不进入索引的正文'
const html = JSON.stringify({ displayType: 'html', version: 1,
  meta: { title: '结构化文章', summary: '简介', updated: '2026-09-28', order: 1, chips: [], tags: [], filters: {} },
  sections: [{ type: 'prose', title: '正文', paragraphs: ['不进入索引的正文'] }],
})

describe('统一内容索引', () => {
  it('任意栏目可混合 md/html，索引携带展示类型但不携带正文', () => {
    const entries = scanContent(fixture({ 'travel/note.md': md, 'travel/plan.json': html, 'code/guide.json': html, 'life/note.md': md }))
    expect(entries).toHaveLength(4)
    expect(entries.find((entry) => entry.section === 'code')).toMatchObject({ displayType: 'html', date: '2026-09-28' })
    expect(entries.find((entry) => entry.section === 'travel' && entry.slug === 'note')).toMatchObject({ displayType: 'md', tags: ['指南', '测试'] })
    expect(JSON.stringify(entries)).not.toContain('不进入索引的正文')
  })

  it.each([
    ['code/bad.md', md.replace('displayType: md', 'displayType: pdf')],
    ['code/bad.md', md.replace('displayType: md\n', '')],
    ['travel/bad.json', html.replace('"html"', '"md"')],
    ['travel/bad.json', html.replace('"prose"', '"unknown"')],
    ['travel/bad.json', '{'],
  ])('非法展示类型或数据会带文件定位报错：%s', (file, data) => {
    expect(() => scanContent(fixture({ [file]: data }))).toThrow(file)
  })

  it('同栏目同名 md/json 阻止构建，不生成冲突路由', () => {
    expect(() => scanContent(fixture({ 'code/same.md': md, 'code/same.json': html }))).toThrow('同名')
  })
})
