import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import SectionPage from './SectionPage'
import packing from '../content/travel/packing-list.json'
import type { TripDataset } from '../lib/travel/types'
import { loadArticle } from '../lib/content/load'

vi.mock('virtual:content-index', () => ({
  contentIndex: ['code', 'travel', 'life'].flatMap((section) => ['md', 'html'].map((displayType, order) => ({
    section, slug: displayType, displayType, title: `${displayType}文章`, summary: '', date: '', order,
    tags: [], chips: [], filters: {},
  }))),
}))
vi.mock('../config/nav', async (importOriginal) => {
  const original = await importOriginal<typeof import('../config/nav')>()
  return { ...original, isSectionKey: (key: string) => key === 'life' || original.isSectionKey(key) }
})
vi.mock('../lib/content/load', () => ({ loadArticle: vi.fn(), prefetchArticle: vi.fn() }))

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('IntersectionObserver', class { observe = vi.fn(); disconnect = vi.fn() })
  vi.mocked(loadArticle).mockImplementation(async (meta) => meta.displayType === 'md'
    ? { displayType: 'md', content: '# Markdown 正文' } : packing as TripDataset)
})

describe('数据驱动的模板选择', () => {
  it.each(['code', 'travel', 'life'])('%s 栏目点击文章可在 md/html 间切换，清单不残留旧状态', async (section) => {
    render(<MemoryRouter initialEntries={[`/${section}`]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes><Route path="/:section/:slug?" element={<SectionPage />} /></Routes>
    </MemoryRouter>)
    expect(await screen.findByRole('heading', { name: 'Markdown 正文' })).toBeTruthy()
    const aside = within(screen.getByRole('complementary'))
    fireEvent.click(await aside.findByRole('link', { name: 'html文章' }))
    expect(await screen.findByRole('heading', { level: 1, name: packing.meta.title })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Markdown 正文' })).toBeNull()
    const check = screen.getAllByRole('checkbox')[0] as HTMLInputElement
    fireEvent.click(check)
    expect(check.checked).toBe(true)
    fireEvent.click(aside.getByRole('link', { name: 'md文章' }))
    expect(await screen.findByRole('heading', { name: 'Markdown 正文' })).toBeTruthy()
    expect(screen.queryByRole('checkbox')).toBeNull()
    fireEvent.click(aside.getByRole('link', { name: 'html文章' }))
    expect((await screen.findAllByRole('checkbox'))[0]).toHaveProperty('checked', false)
    expect(vi.mocked(loadArticle).mock.calls.map(([meta]) => meta.displayType)).toEqual(['md', 'html', 'md', 'html'])
  })
})
