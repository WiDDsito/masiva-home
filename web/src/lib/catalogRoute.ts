import { catalogGroupFor, catalogGroups } from '../content/catalogFilters'

export type SortOrder = 'featured' | 'price-asc' | 'price-desc'

export interface CatalogFilters {
  category: string
  search: string
  sort: SortOrder
  page: number
  showGroupProducts: boolean
}

export function parseSort(value: string | null): SortOrder {
  return value === 'price-asc' || value === 'price-desc' ? value : 'featured'
}

export function readCatalogFilters(hash: string): CatalogFilters {
  const query = new URLSearchParams(hash.split('?')[1] ?? '')
  const page = Number(query.get('pagina'))
  return {
    category: query.get('categoria') || catalogGroups.find(group => group.id === query.get('grupo'))?.id || 'all',
    search: query.get('q')?.trim() ?? '',
    sort: parseSort(query.get('orden')),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    showGroupProducts: query.get('vista') === 'productos',
  }
}

export function catalogRouteQuery({ category, search, sort, page, showGroupProducts }: CatalogFilters) {
  const query = new URLSearchParams()
  const group = catalogGroupFor(category)
  if (group) query.set('grupo', group.id)
  if (category !== 'all' && category !== group?.id) query.set('categoria', category)
  if (category === group?.id && showGroupProducts) query.set('vista', 'productos')
  if (search) query.set('q', search)
  if (sort !== 'featured') query.set('orden', sort)
  if (page > 1) query.set('pagina', String(page))
  return query.size ? `?${query}` : ''
}

export function catalogHrefFor(category: string) {
  return '#catalogo' + catalogRouteQuery({ category, search: '', sort: 'featured', page: 1, showGroupProducts: false })
}
