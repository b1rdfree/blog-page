import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadArticle } from '../lib/content/load'
import type { TripDataset } from '../lib/travel/types'
import packing from '../content/travel/packing-list.json'
import SectionPage from './SectionPage'

vi.mock('../lib/content/load', () => ({ loadArticle: vi.fn(), prefetchArticle: vi.fn() }))

beforeEach(() => {
  vi.mocked(loadArticle).mockReset()
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('IntersectionObserver', class {
    observe = vi.fn()
    disconnect = vi.fn()
  })
})

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes><Route path="/:section/:slug" element={<SectionPage />} /></Routes>
    </MemoryRouter>,
  )
}

describe('栏目容灾 UI', () => {
  it.each(['code', 'travel'])('%s 下载失败保留列表，点击重试恢复真实模板', async (section) => {
    const slug = section === 'code' ? 'git-cheatsheet' : 'packing-list'
    const title = section === 'code' ? '恢复后的文章' : packing.meta.title
    vi.mocked(loadArticle).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(
      section === 'code' ? { displayType: 'md', content: '# 恢复后的文章' } : packing as TripDataset,
    )
    open(`/${section}/${slug}`)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('内容加载失败')
    expect((await within(screen.getByRole('complementary')).findAllByRole('link')).length).toBeGreaterThan(0)
    expect(within(alert).getByRole('button', { name: '刷新页面' })).toBeTruthy()
    fireEvent.click(within(alert).getByRole('button', { name: '重新尝试' }))
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(loadArticle).toHaveBeenCalledTimes(2)
  })

  it.each(['code', 'travel'])('%s 不存在的地址仍显示 404', async (section) => {
    vi.mocked(loadArticle).mockResolvedValue(null)
    open(`/${section}/does-not-exist`)
    expect(await screen.findByRole('heading', { name: '页面不存在' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: '重新尝试' })).toBeNull()
  })
})
