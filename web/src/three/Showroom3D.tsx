import { useCallback, useRef } from 'react'
import { ACESFilmicToneMapping, PCFSoftShadowMap } from 'three'
import { Canvas } from '@react-three/fiber'
import { firstStreetNode, streetNodes } from '../content/showroom'
import type { StreetNodeId } from '../content/showroom'
import { ShowroomScene } from './ShowroomScene'

export interface ShowroomProps {
  nodeId: StreetNodeId
  onMove: (id: StreetNodeId) => void
  onSelect: (productId: string) => void
  onUnavailable: () => void
}

export default function Showroom3D({ onUnavailable, ...sceneProps }: ShowroomProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const connectCanvas = useCallback((element: HTMLCanvasElement | null) => {
    canvas.current?.removeEventListener('webglcontextlost', onUnavailable)
    canvas.current = element
    element?.addEventListener('webglcontextlost', onUnavailable, { once: true })
  }, [onUnavailable])

  return (
    <Canvas
      ref={connectCanvas}
      camera={{ position: streetNodes[firstStreetNode].position, fov: 60, near: .025, far: 28 }}
      dpr={[1, 1.5]}
      frameloop="demand"
      onCreated={({ gl }) => {
        gl.shadowMap.type = PCFSoftShadowMap
        gl.toneMapping = ACESFilmicToneMapping
        gl.toneMappingExposure = 1.1
        gl.domElement.tabIndex = 0
        gl.domElement.setAttribute('aria-label', 'Vista 3D del showroom. Usa las flechas para mirar y las teclas más y menos para el zoom.')
        gl.shadowMap.autoUpdate = false
      }}
      gl={{ alpha: false, antialias: true }}
      shadows>
      <ShowroomScene {...sceneProps} />
    </Canvas>
  )
}
