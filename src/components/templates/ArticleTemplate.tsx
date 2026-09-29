import { lazy, Suspense } from 'react'
import type { ArticleContent } from '../../lib/content/types'

const MarkdownTemplate = lazy(() => import('./MarkdownTemplate'))
const HtmlTemplate = lazy(() => import('./HtmlTemplate'))

export default function ArticleTemplate({ article, articleKey }: { article: ArticleContent; articleKey: string }) {
  let template
  switch (article.displayType) {
    case 'md':
      template = <MarkdownTemplate content={article.content} />
      break
    case 'html':
      template = <HtmlTemplate dataset={article} resetKey={articleKey} />
      break
    default:
      throw new Error('不支持的展示类型')
  }
  return <Suspense fallback={<div className="route-loading" role="status">LOADING…</div>}>
    {template}
  </Suspense>
}
