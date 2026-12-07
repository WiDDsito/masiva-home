import { useEffect, useRef, useState } from 'react'
import { categoryPreviewImage } from '../content/images'
import { catalogGroupFor, catalogGroups, productFamilies } from '../content/catalogFilters'

type Panel = 'all' | (typeof catalogGroups)[number]['id']

export function CatalogMenu({ category, onSelect }: { category: string; onSelect: (id: string) => void }) {
  const [open, setOpen] = useState<Panel | null>(null)
  const [preview, setPreview] = useState('')
  const root = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const activeGroup = catalogGroupFor(category)
  const groups = open === 'all' ? catalogGroups : catalogGroups.filter(group => group.id === open)
  const family = productFamilies.find(item => item.id === preview)
  const image = categoryPreviewImage(preview)

  useEffect(() => {
    if (!open) return
    if (window.matchMedia('(max-width: 760px)').matches) root.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(null) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  function toggle(id: Panel, button: HTMLButtonElement) {
    const group = catalogGroupFor(id)
    trigger.current = button
    setPreview(group?.ids.includes(category) ? category : (group ?? catalogGroups[0]).ids[0])
    setOpen(current => id !== 'all' && !current && category !== id ? null : current === id && category === id ? null : id)
    onSelect(id)
  }

  function choose(id: string) {
    onSelect(id)
    setOpen(null)
    trigger.current?.focus({ preventScroll: true })
  }

  return <nav className="catalog-nav" aria-label="Categorías del catálogo" ref={root} onKeyDown={event => {
    if (event.key !== 'Escape' || !open) return
    event.stopPropagation()
    setOpen(null)
    trigger.current?.focus({ preventScroll: true })
  }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(null) }}>
    <div className="catalog-nav__bar">
      <button className="catalog-nav__all" type="button" aria-pressed={category === 'all'}
        aria-expanded={open === 'all'} aria-controls="catalog-categories" onClick={event => toggle('all', event.currentTarget)}>
        <span aria-hidden="true">☰</span> Todas las categorías <span aria-hidden="true">{open === 'all' ? '−' : '+'}</span>
      </button>
      <div className="catalog-nav__shortcuts">
        {catalogGroups.map(group => (
          <button key={group.id} type="button" aria-pressed={activeGroup?.id === group.id}
            aria-expanded={open === group.id} aria-controls="catalog-categories"
            onClick={event => toggle(group.id, event.currentTarget)}>{group.name}</button>
        ))}
      </div>
    </div>
    {open && <div className="catalog-menu" id="catalog-categories" data-lenis-prevent>
      <div className={open === 'all' ? 'catalog-menu__links' : 'catalog-menu__links catalog-menu__links--focused'}>
        {groups.map(group => <div key={group.id}>
          <h2>{group.name}</h2>
          <ul className="catalog-menu__families">
            {group.ids.map(id => <li key={id}><button type="button" aria-pressed={category === id}
              onMouseEnter={() => setPreview(id)} onFocus={() => setPreview(id)} onClick={() => choose(id)}>
              {productFamilies.find(item => item.id === id)?.name}
            </button></li>)}
          </ul>
        </div>)}
      </div>
      <div className="catalog-menu__preview">
        {image && <img src={image} alt="" width="400" height="300" />}
        <div><strong>{family?.name}</strong>
          <button type="button" onClick={() => choose(preview)}>Ver categoría <span aria-hidden="true">↗</span></button>
        </div>
      </div>
    </div>}
  </nav>
}
