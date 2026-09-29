import { useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import type { ArticleMeta } from '../lib/content/types'

type Props = {
  section: string
  docs: ArticleMeta[]
  activeSlug?: string
  /** hover / focus 时把正文提前下载好，点开几乎不用等 */
  onPrefetch?: (section: string, slug: string) => void
  /** 少于这个篇数就不显示搜索框，省得只有两三篇时还占一行 */
  searchThreshold?: number
}

/** 列表的一行：要么是独立文章，要么是一个可折叠的一级分组 */
type Row =
  | { kind: 'group'; label: string; items: ArticleMeta[] }
  | { kind: 'doc'; doc: ArticleMeta }

/**
 * 按 group 把文章收成一级分组，没写 group 的保持平铺。
 * 顺序沿用原列表（order / 日期），同一个分组名重复出现时合并进第一次出现的那一组。
 */
function buildRows(items: ArticleMeta[]): Row[] {
  const rows: Row[] = []
  const groups = new Map<string, Extract<Row, { kind: 'group' }>>()

  for (const doc of items) {
    const label = doc.group?.trim()
    if (!label) {
      rows.push({ kind: 'doc', doc })
      continue
    }
    const existing = groups.get(label)
    if (existing) existing.items.push(doc)
    else {
      const row: Row = { kind: 'group', label, items: [doc] }
      groups.set(label, row)
      rows.push(row)
    }
  }

  return rows
}

/**
 * 参与搜索的文本。
 * 正文是按需加载的，列表里只有 meta，所以只搜标题 / 摘要 / 标签 / slug 和分组名——
 * 和旅游列表一致。要搜正文片段得等点开后在正文里 Ctrl-F。
 */
function haystackOf(doc: ArticleMeta): string {
  return [doc.title, doc.summary, doc.slug, doc.group ?? '', doc.tags.join(' ')].join('\n').toLowerCase()
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 把命中的关键词包成 <mark>，split 带捕获组时奇数下标就是匹配段 */
function Highlight({ text, tokens }: { text: string; tokens: string[] }) {
  if (tokens.length === 0) return <>{text}</>

  const parts = text.split(new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi'))

  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className="doc-mark">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  )
}

export default function DocList({
  section,
  docs,
  activeSlug,
  onPrefetch,
  searchThreshold = 3,
}: Props) {
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())

  // 换栏目时清掉关键词和折叠状态，否则会带着上一个栏目的词进入新列表
  useEffect(() => {
    setQuery('')
    setCollapsed(new Set())
  }, [section])

  // 篇数不多，但预先拼好搜索串，敲键时只做 includes
  const haystacks = useMemo(
    () => new Map(docs.map((doc) => [doc.slug, haystackOf(doc)])),
    [docs],
  )

  const tokens = useMemo(
    () => query.trim().toLowerCase().split(/\s+/).filter(Boolean),
    [query],
  )

  const filtered = useMemo(() => {
    if (tokens.length === 0) return docs
    return docs.filter((doc) => {
      const hay = haystacks.get(doc.slug) ?? ''
      return tokens.every((token) => hay.includes(token))
    })
  }, [docs, tokens, haystacks])

  const rows = useMemo(() => buildRows(filtered), [filtered])

  if (docs.length === 0) {
    return (
      <div className="doc-list-empty">
        <p>这个栏目还没有文档。</p>
        <p className="doc-list-empty-hint">
          在 <code>src/content/{section}/</code> 下新建一个 .md 或 .json 文件即可自动出现。
        </p>
      </div>
    )
  }

  const showSearch = docs.length >= searchThreshold
  // 搜索时全展开，否则命中的文章可能藏在折叠的分组里看不见
  const searching = tokens.length > 0
  const isOpen = (label: string) => searching || !collapsed.has(label)

  const toggleGroup = (label: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (!next.delete(label)) next.add(label)
      return next
    })

  /** 用普通函数而不是子组件：NavLink 的类型保持稳定，不会因为重渲染而整棵卸载重建 */
  const renderDoc = (doc: ArticleMeta) => (
    <NavLink
      key={doc.slug}
      to={`/${section}/${doc.slug}`}
      className={({ isActive }) =>
        isActive || doc.slug === activeSlug ? 'doc-item is-active' : 'doc-item'
      }
      onMouseEnter={() => onPrefetch?.(section, doc.slug)}
      onFocus={() => onPrefetch?.(section, doc.slug)}
    >
      <span className="doc-item-title">
        <Highlight text={doc.title} tokens={tokens} />
      </span>
      {doc.summary ? (
        <span className="doc-item-summary">
          <Highlight text={doc.summary} tokens={tokens} />
        </span>
      ) : null}
      <span className="doc-item-meta">
        {doc.date ? <span>{doc.date}</span> : null}
        {doc.tags.length > 0 ? <span className="doc-item-tags">{doc.tags.join(' · ')}</span> : null}
      </span>
    </NavLink>
  )

  /** 一级分组：标题行是按钮，展开后列出组内文章 */
  const renderGroup = (row: Extract<Row, { kind: 'group' }>) => {
    const open = isOpen(row.label)
    return (
      <div key={row.label} className="doc-group">
        <button
          type="button"
          className="doc-group-hd"
          aria-expanded={open}
          aria-controls={`doc-group-${row.label}`}
          onClick={() => toggleGroup(row.label)}
        >
          <span className="doc-group-caret" aria-hidden="true">
            {open ? '▾' : '▸'}
          </span>
          <span className="doc-group-label">
            <Highlight text={row.label} tokens={tokens} />
          </span>
          <span className="doc-group-count">{row.items.length}</span>
        </button>
        {open ? (
          <div className="doc-group-body" id={`doc-group-${row.label}`}>
            {row.items.map((doc) => renderDoc(doc))}
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div className="doc-list-wrap">
      {showSearch ? (
        <div className="doc-search">
          <input
            type="search"
            className="doc-search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setQuery('')
            }}
            placeholder="搜标题、标签…"
            aria-label={`搜索${section}栏目文档`}
          />
          {query ? (
            <button
              type="button"
              className="doc-search-clear"
              onClick={() => setQuery('')}
              aria-label="清空搜索"
            >
              ×
            </button>
          ) : null}
        </div>
      ) : null}

      {showSearch ? (
        <p className="doc-search-count">
          {filtered.length === docs.length
            ? `共 ${docs.length} 篇`
            : `筛出 ${filtered.length} / ${docs.length} 篇`}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <p className="doc-search-empty">没有匹配的文档，换个词试试。</p>
      ) : (
        <nav className="doc-list" aria-label="文档列表">
          {rows.map((row) => (row.kind === 'doc' ? renderDoc(row.doc) : renderGroup(row)))}
        </nav>
      )}
    </div>
  )
}