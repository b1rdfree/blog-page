import '../styles/reading.css'
import { lazy, Suspense, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { getNavItem, isSectionKey } from '../config/nav'
import { getArticleMeta, getSectionArticles } from '../lib/content/meta'
import { prefetchArticle } from '../lib/content/load'
import { useArticle } from '../lib/content/useArticle'
import ArticleTemplate from '../components/templates/ArticleTemplate'
import DocList from '../components/DocList'
import ContentError from '../components/ContentError'
import ContentBoundary from '../components/ContentBoundary'
import NotFound from './NotFound'

const TripList = lazy(() => import('../components/travel/TripList'))

export default function SectionPage() {
  const { section = '', slug } = useParams()

  if (!isSectionKey(section)) return <NotFound />

  const navItem = getNavItem(section)

  return (
    <ArticleSection
      section={section}
      slug={slug}
      navLabel={navItem?.label ?? section}
      navDesc={navItem?.desc}
      listStyle={navItem?.listStyle}
    />
  )
}

function ArticleSection({
  section,
  slug,
  navLabel,
  navDesc,
  listStyle,
}: {
  section: string
  slug: string | undefined
  navLabel: string
  navDesc?: string
  listStyle?: 'travel'
}) {
  const docs = getSectionArticles(section)
  // 没带 slug 时默认打开第一篇
  const activeMeta = slug ? getArticleMeta(section, slug) : docs[0]

  // 根据文章元数据加载正文，两种模板均与栏目名称无关。
  const { data, loading, missing, error, retry } = useArticle(activeMeta)

  // 切换文档后回到顶部，否则会停在上一篇的滚动位置
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [section, slug])

  // 指定了 slug 但 meta 里查不到 = 地址写错；或 .md 文件被删了 → 走 404
  if ((slug && !activeMeta) || missing) return <NotFound />

  return (
    <div className="section-page">
      <aside className="section-aside">
        <div className="section-aside-head">
          <h2 className="section-aside-title">
            <span className="section-aside-prompt" aria-hidden="true">
              //
            </span>
            {navLabel}
          </h2>
          {navDesc ? <p className="section-aside-desc">{navDesc}</p> : null}
        </div>
        <Suspense fallback={<div role="status">LOADING…</div>}>
          {listStyle === 'travel' ? (
            <TripList key={section} section={section} items={docs} activeSlug={activeMeta?.slug}
              onPrefetch={(slug) => prefetchArticle(section, slug)} />
          ) : (
            <DocList section={section} docs={docs} activeSlug={activeMeta?.slug} onPrefetch={prefetchArticle} />
          )}
        </Suspense>
      </aside>

      <section className="section-content">
        {error ? <ContentError kind={error} onRetry={retry} /> : data ? (
          <ContentBoundary key={`${section}/${activeMeta?.slug}`}>
            <ArticleTemplate article={data} articleKey={`${section}/${activeMeta?.slug}`} />
          </ContentBoundary>
        ) : loading ? (
          <div className="route-loading" role="status">LOADING…</div>
        ) : (
          <div className="empty-state">
            <h2>还没有内容</h2>
            <p>
              把声明了展示类型的 .md 或 .json 文件放到 <code>src/content/{section}/</code> 目录下就会自动出现在这里。
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
