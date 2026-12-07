import { Component, lazy, Suspense, useCallback, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Magnetic } from '../components/Magnetic'
import { SplitText } from '../components/SplitText'
import { firstStreetNode, showroomCatalogHref, showroomPieces, streetNodes } from '../content/showroom'
import type { StreetNodeId } from '../content/showroom'

const Showroom3D = lazy(() => import('../three/Showroom3D'))

class ShowroomBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onUnavailable() }
  render() { return this.state.failed ? null : this.props.children }
}

export function Showroom({ onEnter }: { onEnter: () => void }) {
  return (
    <section className="showroom on-dark" id="showroom" aria-labelledby="showroom-title">
      <div className="container showroom__intro">
        <h2 id="showroom-title"><SplitText text="Dale espacio a tus ideas." /></h2>
        <p>Explora la sala, el comedor, el dormitorio y el baño a tu ritmo.</p>
        <div className="showroom__actions">
          <Magnetic><a className="btn btn--primary" href="#recorrido-3d" onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            onEnter()
          }}>Entrar al showroom 3D</a></Magnetic>
          <a className="link" href="#catalogo">Explorar el catálogo</a>
        </div>
      </div>
    </section>
  )
}

export function ShowroomTour({ onExit }: { onExit: () => void }) {
  const [nodeId, setNodeId] = useState<StreetNodeId>(firstStreetNode)
  const [unavailable, setUnavailable] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const node = streetNodes[nodeId]
  const showFallback = useCallback(() => setUnavailable(true), [])
  const moveTo = useCallback((next: StreetNodeId) => {
    setNodeId(current => streetNodes[current].neighbors.includes(next) ? next : current)
  }, [])
  const selectProduct = useCallback((productId: string) => {
    const piece = showroomPieces.find(item => item.productId === productId)
    if (piece) window.location.hash = showroomCatalogHref(piece)
  }, [])

  return (
    <main id="contenido" tabIndex={-1} className="page-view showroom-tour on-dark"
      aria-label="Recorrido 3D" onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          onExit()
        }
      }}>
      <div className="showroom-tour__stage" id="recorrido-3d" ref={stage}>
        {unavailable ? (
          <div className="showroom-tour__status">
            <p role="status">El recorrido 3D no está disponible en este dispositivo.</p>
            <ul aria-label="Muebles del showroom">
              {showroomPieces.map(piece => (
                <li key={piece.productId}><a className="link" href={showroomCatalogHref(piece)}>{piece.name}</a></li>
              ))}
            </ul>
          </div>
        ) : (
          <ShowroomBoundary onUnavailable={showFallback}>
            <Suspense fallback={<p className="showroom-tour__status" role="status">Preparando el recorrido…</p>}>
              <Showroom3D nodeId={nodeId} onMove={moveTo} onSelect={selectProduct} onUnavailable={showFallback} />
            </Suspense>
          </ShowroomBoundary>
        )}
      </div>
      <div className="showroom-tour__footer">
        <a className="link" href="#showroom" onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          onExit()
        }}>Salir del recorrido</a>
        {!unavailable && <details className="showroom-tour__access">
          <summary>Controles del recorrido</summary>
          <p>Arrastra para girar, acerca con la rueda o pellizcando y pulsa los anillos para avanzar. Con teclado, usa las flechas para mirar y + o − para el zoom.</p>
          <ul aria-label="Puntos cercanos">
            {node.neighbors.map(id => (
              <li key={id}><button type="button" onClick={() => {
                moveTo(id)
                stage.current?.querySelector('canvas')?.focus({ preventScroll: true })
              }}>{streetNodes[id].label}</button></li>
            ))}
          </ul>
          <ul aria-label="Muebles del ambiente">
            {showroomPieces.filter(piece => piece.room === node.room).map(piece => (
              <li key={piece.productId}><a className="link" href={showroomCatalogHref(piece)}>{piece.name}</a></li>
            ))}
          </ul>
        </details>}
      </div>
    </main>
  )
}
