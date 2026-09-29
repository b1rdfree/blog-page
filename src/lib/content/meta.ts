import { contentIndex } from 'virtual:content-index'

export const allArticles = [...contentIndex].sort((a, b) =>
  a.order - b.order || b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'zh-CN'),
)

export function getSectionArticles(section: string) {
  return allArticles.filter((article) => article.section === section)
}

export function getArticleMeta(section: string, slug: string) {
  return allArticles.find((article) => article.section === section && article.slug === slug)
}

export function getRecentArticles(limit = 6) {
  return allArticles.filter((article) => article.date)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit)
}
