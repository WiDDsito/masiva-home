import { useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { catalogHrefFor } from '../lib/catalogRoute'
import { categoryPreviewImage } from '../content/images'
import { catalogGroups as groups, productFamilies } from '../content/catalogFilters'

export function MegaMenu({ onSelect, mobile = false }: { onSelect: (id: string) => void; mobile?: boolean }) {
  const [active, setActive] = useState(0)
  const menuId = mobile ? 'mega-tienda-movil' : 'mega-tienda'
  const panelId = menuId + '-panel'
  const group = groups[active]

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % groups.length; break
      case 'ArrowLeft': next = (index + groups.length - 1) % groups.length; break
      case 'Home': next = 0; break
      case 'End': next = groups.length - 1; break
      default: return
    }
    event.preventDefault()
    setActive(next)
    document.getElementById(menuId + '-tab-' + next)?.focus()
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    onSelect(id)
  }

  return <div className={mobile ? 'mega mega--mobile' : 'mega'} id={menuId} data-lenis-prevent>
    <div className="mega__inner">
      <div className="mega__tabs" role="tablist" aria-label="Categorías de la tienda">
        {groups.map((group, index) => <button key={group.name} type="button" role="tab"
          id={menuId + '-tab-' + index} aria-selected={index === active} aria-controls={panelId}
          tabIndex={index === active ? 0 : -1} onClick={() => setActive(index)}
          onKeyDown={event => moveTab(event, index)}>{group.name}</button>)}
      </div>
      <div className="mega__group" role="tabpanel" id={panelId} aria-labelledby={menuId + '-tab-' + active}>
        <div className="mega__cards">
          {group.ids.map(id => (
            <a key={id} className="mega__link" href={catalogHrefFor(id)} onClick={event => navigate(event, id)}>
              <img src={categoryPreviewImage(id)} alt="" loading="lazy" width="400" height="300" />
              <span>{productFamilies.find(family => family.id === id)?.name}</span>
            </a>
          ))}
          <a className="mega__link" href={catalogHrefFor(group.id)} onClick={event => navigate(event, group.id)}>
            <span className="mega__group-card">
              <span>Ver todo en {group.name} <span className="mega__group-arrow" aria-hidden="true">→</span></span>
            </span>
            <span aria-hidden="true">Ver todo</span>
          </a>
        </div>
      </div>
      <a className="mega__all btn btn--primary" href="#catalogo" onClick={event => navigate(event, 'all')}>Ver toda la tienda</a>
    </div>
  </div>
}
