import { useEffect, useState } from 'react'
import { loadWooVariationDetail } from '../content/wooCatalog'
import type { WooCatalogEntry, WooVariationDetail } from '../content/wooCatalog'
import { resolveWooVariationDefinition, writeVariationPreset } from '../content/wooVariations'

type VariationRequest = { id: number; detail: WooVariationDetail | null }

export function WooCatalogCard({ product, catalogQuery = '' }: { product: WooCatalogEntry; catalogQuery?: string }) {
  const { name, photos, priceLabel, variantGroup } = product
  const [selection, setSelection] = useState<ReadonlyMap<string, string>>(() => new Map())
  const [request, setRequest] = useState<VariationRequest>()
  const [photoPosition, setPhotoPosition] = useState({ variantId: undefined as number | undefined, index: 0 })
  const resolution = variantGroup ? resolveWooVariationDefinition(variantGroup, selection) : undefined
  const variationId = resolution?.status === 'matched' ? resolution.id : undefined

  useEffect(() => {
    if (variationId === undefined) return
    const controller = new AbortController()
    void loadWooVariationDetail(variationId, controller.signal).then(detail => {
      if (!controller.signal.aborted) {
        setRequest({ id: variationId, detail: detail?.parent === product.id ? detail : null })
      }
    }).catch(() => {
      if (!controller.signal.aborted) setRequest({ id: variationId, detail: null })
    })
    return () => controller.abort()
  }, [product.id, variationId])

  const detail = request?.id === variationId ? request?.detail : undefined
  const featured = detail?.photo
  const gallery = featured && featured.src !== photos[0]?.src
    ? [featured, ...photos.filter(photo => photo.src !== featured.src)]
    : photos
  const variantId = detail?.id
  const index = photoPosition.variantId === variantId && photoPosition.index < gallery.length ? photoPosition.index : 0
  const photo = gallery[index]
  const query = new URLSearchParams(catalogQuery)
  if (variationId !== undefined) writeVariationPreset(query, variationId, selection)
  const href = `#producto/${product.id}${query.size ? `?${query}` : ''}`

  function choose(key: string, value: string) {
    setSelection(current => {
      const next = new Map(current)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    })
    setPhotoPosition({ variantId: undefined, index: 0 })
  }

  function movePhoto(direction: number) {
    setPhotoPosition({ variantId, index: (index + direction + gallery.length) % gallery.length })
  }

  return <article className="catalog-card catalog-card--woo">
    <div className="catalog-card__gallery">
      <a className="catalog-card__photo" href={href} aria-label={name} tabIndex={-1}>
        {photo && <img src={photo.src} alt={photo.alt} width="600" height="600" loading="lazy" decoding="async" />}
      </a>
      {gallery.length > 1 && <div className="catalog-card__gallery-controls" role="group" aria-label={`Fotos de ${name}`}>
        <button type="button" aria-label="Foto anterior" onClick={() => movePhoto(-1)}><span aria-hidden="true">‹</span></button>
        <span aria-live="polite">{index + 1} / {gallery.length}</span>
        <button type="button" aria-label="Foto siguiente" onClick={() => movePhoto(1)}><span aria-hidden="true">›</span></button>
      </div>}
    </div>
    <div className="catalog-card__info">
      <h3>{name}</h3>
      {variantGroup && <fieldset className="catalog-card__variants">
        <legend className="visually-hidden">Variantes de {name}</legend>
        {variantGroup.axes.map(axis => (
          <label key={axis.key}>
            <span className="visually-hidden">{axis.name}</span>
            <select value={selection.get(axis.key) ?? ''} onChange={event => choose(axis.key, event.target.value)}>
              <option value="">{axis.name}</option>
              {axis.terms.map(term => <option value={term.slug} key={term.slug}>{term.name}</option>)}
            </select>
          </label>
        ))}
      </fieldset>}
      <div className="catalog-card__price" aria-live="polite">
        <strong>{detail?.priceLabel ?? priceLabel}</strong>
        {variationId !== undefined && detail === undefined && <p>Cargando variante…</p>}
        {detail === null && <p>Precio de variante no disponible aquí.</p>}
        {resolution?.status === 'missing' && <p>Esta combinación no está disponible.</p>}
        {resolution?.status === 'ambiguous' && <p>Consulta esta combinación en la ficha.</p>}
      </div>
    </div>
    <a className="catalog-card__link btn btn--ghost" href={href} aria-label={`Ver producto: ${name}`}>Ver producto</a>
  </article>
}
