import { catalogCategoryLabel, catalogGroupFor } from '../content/catalogFilters'
import { catalogHrefFor, catalogRouteQuery } from '../lib/catalogRoute'
import type { CatalogFilters } from '../lib/catalogRoute'

export function CatalogBreadcrumb({ filters, product, productCategories = [] }: { filters: CatalogFilters; product?: string; productCategories?: string[] }) {
  const { search } = filters
  const contextGroup = catalogGroupFor(filters.category)
  const inferred = productCategories.find(id => !contextGroup || contextGroup.ids.includes(id))
  const category = ((filters.category === 'all' || filters.category === contextGroup?.id) && inferred) || filters.category
  const group = catalogGroupFor(category)
  const trail: { label: string; href?: string }[] = [
    { label: 'Inicio', href: '#inicio' },
    { label: 'Catálogo', href: '#catalogo' },
  ]
  const contextHref = '#catalogo' + catalogRouteQuery(filters)
  if (group) trail.push({ label: group.name, href: product && category === group.id ? contextHref : catalogHrefFor(group.id) })
  if (category !== 'all' && category !== group?.id) {
    trail.push({ label: catalogCategoryLabel(category) ?? 'Categoría', href: product && category === filters.category ? contextHref : catalogHrefFor(category) })
  }
  if (search && !product) trail.push({ label: `Búsqueda: “${search}”` })
  if (product) trail.push({ label: product })

  return <nav aria-label="Ruta de navegación">
    <ol className="catalog-page__breadcrumb" role="list">
      {trail.map(({ label, href }, index) => (
        <li key={index}>
          {index > 0 && <span aria-hidden="true">/</span>}
          {index < trail.length - 1 && href ? <a href={href}>{label}</a> : <span aria-current="page">{label}</span>}
        </li>
      ))}
    </ol>
  </nav>
}
