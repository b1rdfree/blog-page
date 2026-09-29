import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import DocList from './DocList'
import type { ArticleMeta } from '../lib/content/types'

function doc(slug: string, title: string, group?: string): ArticleMeta {
  return {
    section: 'shopping', slug, displayType: 'html', title,
    summary: `${title}摘要`, date: '2026-09-28', tags: ['标签'], order: 1,
    chips: [], filters: {}, group,
  }
}

const docs = [
  doc('a', '动力形式怎么选', '汽车'),
  doc('b', '电池速查', '汽车'),
  doc('c', '随手一篇'),
]

/** 命中高亮会把标题切成 <mark> + 文本，按可访问名匹配不稳，这里直接看链接地址 */
function links() {
  return screen.queryAllByRole('link').map((link) => link.getAttribute('href'))
}

function renderList(items: ArticleMeta[] = docs) {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <DocList section="shopping" docs={items} onPrefetch={vi.fn()} />
    </MemoryRouter>,
  )
}

describe('左侧列表的一级分组', () => {
  it('group 相同的文章收进一个可折叠分组，没写 group 的仍平铺', () => {
    renderList()
    const group = screen.getByRole('button', { name: /汽车/ })
    expect(group.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('link', { name: /动力形式怎么选/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /随手一篇/ })).toBeTruthy()

    // 折叠后组内文章从列表移除，分组标题和无分组的文章仍在
    fireEvent.click(group)
    expect(group.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('link', { name: /动力形式怎么选/ })).toBeNull()
    expect(screen.getByRole('link', { name: /随手一篇/ })).toBeTruthy()

    fireEvent.click(group)
    expect(screen.getByRole('link', { name: /动力形式怎么选/ })).toBeTruthy()
  })

  it('搜索命中组内文章时自动展开折叠的分组，搜分组名能带出整组', () => {
    renderList()
    fireEvent.click(screen.getByRole('button', { name: /汽车/ }))
    // 折叠后只剩没写 group 的那篇
    expect(links()).toEqual(['/shopping/c'])

    const search = screen.getByRole('searchbox')

    fireEvent.change(search, { target: { value: '电池' } })
    expect(links()).toEqual(['/shopping/b'])

    // 分组名也参与搜索：命中整组
    fireEvent.change(search, { target: { value: '汽车' } })
    expect(links()).toEqual(['/shopping/a', '/shopping/b'])
  })
})
