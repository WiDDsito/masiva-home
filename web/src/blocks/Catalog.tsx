import { useEffect, useRef, useState } from 'react'
import { catalogCategoryLabel, catalogFilterCategories, catalogGroups } from '../content/catalogFilters'
import { catalogRouteQuery, parseSort, readCatalogFilters } from '../lib/catalogRoute'
import type { CatalogFilters } from '../lib/catalogRoute'
import { categoryPreviewImage } from '../content/images'
import { CatalogBreadcrumb } from '../components/CatalogBreadcrumb'
import type { WooCategory } from '../content/wooCatalog'
import { loadWooCategoryFilters, loadWooProducts } from '../content/wooCatalog'
import { WooCatalogCard } from '../components/WooCatalogCard'
import { CatalogMenu } from '../components/CatalogMenu'
import { Button } from '../components/Button'
import { useCart } from '../lib/CartContext'
import '../styles/catalog.css'

type ProductPage = Awaited<ReturnType<typeof loadWooProducts>>
type ProductRequest =
  | { key: string; status: 'error' }
  | { key: string; status: 'ready'; result: ProductPage }

function productQuery({ page, search, sort }: CatalogFilters, categoryIds: number[]) {
  const query = new URLSearchParams({ page: String(page), per_page: '12' })
  if (categoryIds.length) {
    query.set('category', categoryIds.join(','))
    if (categoryIds.length > 1) query.set('category_operator', 'in')
  }
  if (search.trim()) query.set('search', search.trim())
  if (sort !== 'featured') {
    query.set('orderby', 'price')
    query.set('order', sort === 'price-asc' ? 'asc' : 'desc')
  }
  return query.toString()
}

function CatalogBagButton() {
  const { count, setOpen } = useCart()
  return <button type="button" className="catalog-page__cart" onClick={() => setOpen(true)}>Ver carrito ({count})</button>
}

export function Catalog({ focusSearch = false }: { focusSearch?: boolean }) {
  const [filters, setFilters] = useState(() => readCatalogFilters(window.location.hash))
  const [draftSearch, setDraftSearch] = useState(filters.search)
  const [categoryIds, setCategoryIds] = useState<Map<string, WooCategory> | 'error' | null>(null)
  const [categoryAttempt, setCategoryAttempt] = useState(0)
  const [productAttempt, setProductAttempt] = useState(0)
  const [request, setRequest] = useState<ProductRequest | null>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const { category, search, sort, page } = filters
  const catalogQuery = catalogRouteQuery(filters)

  const group = catalogGroups.find(item => item.id === category)
  const showFamilies = Boolean(group && !search && !filters.showGroupProducts)
  const families = group?.ids ?? [category]
  const resolvedIds = categoryIds instanceof Map
    ? [...new Set(families.flatMap(id => {
      const wooId = categoryIds.get(id)?.id
      return wooId === undefined ? [] : [wooId]
    }))]
    : []
  const query = !showFamilies && (category === 'all' || resolvedIds.length) ? productQuery(filters, resolvedIds) : null
  const requestKey = query === null ? null : `${query}:${productAttempt}`
  const current = request?.key === requestKey ? request : null
  const result = current?.status === 'ready' ? current.result : null
  const updating = query !== null && !current && request?.status === 'ready'
  const displayed = result ?? (updating && request?.status === 'ready' ? request.result : null)
  const categoryName = catalogCategoryLabel(category)
  const categoryError = category !== 'all' && categoryIds === 'error'
  const unmatched = category !== 'all' && categoryIds instanceof Map && !resolvedIds.length && !showFamilies
  const isLoading = !categoryError && !unmatched && (showFamilies ? categoryIds === null : current === null && !updating)

  function navigate(next: CatalogFilters) {
    const hash = '#catalogo' + catalogRouteQuery(next)
    if (window.location.hash !== hash) window.history.pushState(window.history.state, '', hash)
    setFilters(next)
  }

  useEffect(() => {
    const nextSearch = draftSearch.trim()
    if (nextSearch === filters.search) return
    const timer = window.setTimeout(() => {
      navigate({ ...filters, search: nextSearch, page: 1 })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [draftSearch, filters])

  useEffect(() => { if (focusSearch) searchInput.current?.focus() }, [focusSearch])
  useEffect(() => {
    if (!window.location.hash.startsWith('#catalogo')) return
    const searchFlag = new URLSearchParams(window.location.hash.split('?')[1]).has('buscar')
    const next = `#catalogo${catalogQuery}${searchFlag ? (catalogQuery ? '&buscar' : '?buscar') : ''}`
    if (window.location.hash !== next) window.history.replaceState(window.history.state, '', next)
  }, [catalogQuery])
  useEffect(() => {
    const restore = () => {
      if (window.location.hash.startsWith('#catalogo')) {
        const restored = readCatalogFilters(window.location.hash)
        setDraftSearch(restored.search)
        setFilters(restored)
      }
    }
    window.addEventListener('hashchange', restore)
    return () => window.removeEventListener('hashchange', restore)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadWooCategoryFilters(controller.signal).then(ids => {
      if (!controller.signal.aborted) setCategoryIds(ids)
    }).catch(() => {
      if (!controller.signal.aborted) setCategoryIds('error')
    })
    return () => controller.abort()
  }, [categoryAttempt])

  useEffect(() => {
    if (query === null || requestKey === null) return
    const controller = new AbortController()
    void loadWooProducts(query, controller.signal).then(result => {
      if (!controller.signal.aborted) setRequest({ key: requestKey, status: 'ready', result })
    }).catch(() => {
      if (!controller.signal.aborted) setRequest({ key: requestKey, status: 'error' })
    })
    return () => controller.abort()
  }, [query, requestKey])

  const clear = () => selectCategory('all')
  const clearSearch = () => {
    setDraftSearch('')
    navigate({ ...filters, search: '', page: 1 })
  }
  const selectCategory = (id: string) => {
    setDraftSearch('')
    navigate({ category: id, search: '', page: 1, sort: 'featured', showGroupProducts: false })
  }
  const retry = () => {
    if (categoryError) {
      setCategoryIds(null)
      setCategoryAttempt(attempt => attempt + 1)
    } else {
      setProductAttempt(attempt => attempt + 1)
    }
  }
  const goToPage = (next: number) => navigate({ ...filters, page: next })

  return <section className="catalog-page" id="catalogo" aria-labelledby="catalogo-title">
    <div className="container">
      <CatalogBreadcrumb filters={filters} />
      <div className="catalog-page__heading">
        <div><h1 id="catalogo-title">Catálogo de muebles</h1><p>Encuentra la pieza que buscas.</p></div>
        <label className="catalog-page__search"><span className="visually-hidden">Buscar en el catálogo</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input ref={searchInput} id="catalog-search" type="search" name="q" autoComplete="off" spellCheck={false} placeholder="Busca un mueble o SKU…" value={draftSearch} onChange={event => setDraftSearch(event.target.value)} /></label>
      </div>
      <CatalogMenu category={category} onSelect={selectCategory} />
      <div className="catalog-page__toolbar">
        <div className="catalog-page__selection">
          <h2>{category === 'all' ? 'Todos los muebles' : categoryName ?? 'Categoría del catálogo'}</h2>
          {showFamilies && group && <a className="link catalog-page__group-products"
            href={`#catalogo${catalogRouteQuery({ ...filters, showGroupProducts: true })}`}>
            Ver todos los productos de {group.name}
          </a>}
          {result && <p role="status">{result.total} {result.total === 1 ? 'producto' : 'productos'}</p>}
        </div>
        <div className="catalog-page__filters">
          <label>
            <span className="visually-hidden">Filtrar por categoría</span>
            <select aria-label="Filtrar por categoría" value={category} onChange={event => selectCategory(event.target.value)}>
              <option value="all">Todas las categorías</option>
              {category !== 'all' && !categoryName && <option value={category}>Categoría seleccionada</option>}
              {catalogGroups.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              {catalogFilterCategories.filter(item => !catalogGroups.some(group => group.id === item.id)).map(item => <option key={item.id} value={item.id}>{item.name}{categoryIds instanceof Map && !categoryIds.has(item.id) ? ' (sin equivalencia)' : ''}</option>)}
            </select>
          </label>
          {!showFamilies && <label>
            <span className="visually-hidden">Ordenar productos</span>
            <select aria-label="Ordenar productos" value={sort} onChange={event => {
              const value = parseSort(event.target.value)
              navigate({ ...filters, sort: value, page: 1 })
            }}>
              <option value="featured">Más recientes</option><option value="price-asc">Menor precio</option><option value="price-desc">Mayor precio</option>
            </select>
          </label>}
          <CatalogBagButton />
        </div>
      </div>
      {(search || (!showFamilies && category !== 'all')) && <div className="catalog-page__active">
        <button type="button" onClick={search ? clearSearch : clear}>
          {search ? 'Limpiar búsqueda' : 'Limpiar filtros'} <span aria-hidden="true">×</span>
        </button>
      </div>}
      {updating && <p role="status">Actualizando resultados…</p>}
      {isLoading ? <div className="catalog-page__empty" role="status">Cargando catálogo de WooCommerce…</div>
        : categoryError || current?.status === 'error' ? <div className="catalog-page__empty">
          <p role="alert">{categoryError ? 'No pudimos cargar las categorías de WooCommerce.' : 'No pudimos cargar los productos de WooCommerce.'}</p>
          <Button variant="ghost" onClick={retry}>Volver a intentar</Button>
        </div>
        : showFamilies && group ? <div className="catalog-grid catalog-family-grid">
          {group.ids.map(id => {
            const name = catalogCategoryLabel(id)
            const image = categoryPreviewImage(id)
            const count = categoryIds instanceof Map ? categoryIds.get(id)?.count : undefined
            return <a className="catalog-family" key={id} href={`#catalogo${catalogRouteQuery({
              category: id, search: '', sort: 'featured', page: 1, showGroupProducts: false,
            })}`}>
              {image && <img src={image} alt="" width="400" height="300" loading="lazy" decoding="async" />}
              <div><h3>{name}</h3>{typeof count === 'number' && <span>{count} {count === 1 ? 'producto' : 'productos'}</span>}</div>
            </a>
          })}
        </div>
        : unmatched ? <div className="catalog-page__empty"><p role="status">Este filtro no tiene una categoría equivalente en WooCommerce.</p></div>
        : displayed?.cards.length ? <div className="catalog-grid" aria-busy={updating}>{displayed.cards.map(card => (
          <WooCatalogCard key={card.id} product={card} catalogQuery={catalogQuery} />
        ))}</div>
        : updating ? null : <div className="catalog-page__empty">
          <h3>{search ? 'No encontramos ese mueble.' : 'No encontramos productos.'}</h3>
          {page > 1 ? <Button variant="ghost" onClick={() => goToPage(1)}>Volver a la primera página</Button>
            : (category !== 'all' || search) && <Button variant="ghost" onClick={clear}>Ver todos los muebles</Button>}
        </div>}
      {result && result.totalPages > 1 && page <= result.totalPages && <nav className="catalog-page__pagination" aria-label="Paginación del catálogo">
        <button className="btn btn--ghost" type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>Anterior</button>
        <span>Página {page} de {result.totalPages}</span>
        <button className="btn btn--ghost" type="button" disabled={page >= result.totalPages} onClick={() => goToPage(page + 1)}>Siguiente</button>
      </nav>}
      <p className="catalog-page__note">Precios en soles. Disponibilidad y entrega por confirmar.</p>
    </div>
  </section>
}
