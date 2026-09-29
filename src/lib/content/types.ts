import type { TripDataset, TripFilters } from '../travel/types.ts'

export type DisplayType = 'md' | 'html'

/** 仅用于索引和列表，正文不进入首页依赖。栏目与展示类型彼此独立。 */
export type ArticleMeta = {
  section: string
  slug: string
  displayType: DisplayType
  title: string
  summary: string
  date: string
  tags: string[]
  order: number
  chips: string[]
  filters: TripFilters
  /** 可选：左侧列表的一级分组名，同名归到一个可折叠分组下 */
  group?: string
}

/** html 表示由结构化 JSON 驱动的 HTML 组件模板，不接受任意 HTML 字符串。 */
export type ArticleContent = { displayType: 'md'; content: string } | TripDataset
