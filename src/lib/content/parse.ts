import type { TripDataset } from '../travel/types.ts'

export function parseMarkdown(raw: string): { data: Record<string, unknown>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw)
  if (!match) return { data: {}, body: raw }

  const data: Record<string, unknown> = {}
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const index = trimmed.indexOf(':')
    if (index === -1) continue

    const key = trimmed.slice(0, index).trim()
    let value: unknown = trimmed.slice(index + 1).trim()

    if (typeof value === 'string') {
      if (value.startsWith('[') && value.endsWith(']')) {
        value = value
          .slice(1, -1)
          .split(',')
          .map((item) => item.trim().replace(/^["']|["']$/g, ''))
          .filter(Boolean)
      } else if (/^\d+$/.test(value)) {
        value = Number(value)
      } else {
        value = value.replace(/^["']|["']$/g, '')
      }
    }
    if (key) data[key] = value
  }

  return { data, body: raw.slice(match[0].length) }
}

export function validateDataset(value: unknown): asserts value is TripDataset {
  if (!value || typeof value !== 'object') throw new Error('数据集必须为对象')
  const data = value as Partial<TripDataset>
  if (data.displayType !== 'html' || data.version !== 1) throw new Error('数据集必须声明 displayType: html 和 version: 1')
  const meta = data.meta
  if (!meta || typeof meta.title !== 'string' || typeof meta.summary !== 'string'
    || typeof meta.updated !== 'string' || typeof meta.order !== 'number'
    || !Array.isArray(meta.chips) || !meta.chips.every((v) => typeof v === 'string')
    || !Array.isArray(meta.tags) || !meta.tags.every((v) => typeof v === 'string')
    || !meta.filters || typeof meta.filters !== 'object' || Array.isArray(meta.filters)) {
    throw new Error('数据集 meta 字段不完整')
  }
  const types = ['conclusions', 'table', 'days', 'checklist', 'callout', 'cards', 'stats', 'prose']
  if (!Array.isArray(data.sections) || data.sections.some((section) =>
    !section || !types.includes(section.type) || typeof section.title !== 'string')) {
    throw new Error('数据集 sections 包含无效模块')
  }
}
