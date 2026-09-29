import { useCallback } from 'react'
import { useAsyncContent } from '../useAsyncContent'
import { loadArticle } from './load'
import type { ArticleMeta } from './types'

export function useArticle(meta: ArticleMeta | undefined) {
  const load = useCallback(() => meta ? loadArticle(meta) : Promise.resolve(null), [meta])
  return useAsyncContent(meta ? load : undefined)
}
