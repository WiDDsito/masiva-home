import { streetNodes } from '../content/showroom'
import type { StreetNode, StreetNodeId } from '../content/showroom'

export function ShowroomNodes({ node, onMove }: { node: StreetNode; onMove: (id: StreetNodeId) => void }) {
  return <>{node.neighbors.map(id => {
    const [x, , z] = streetNodes[id].position
    return (
      <group key={id} position={[x, .015, z]} rotation-x={-Math.PI / 2} onClick={event => {
        event.stopPropagation()
        if (event.button === 0 && event.delta <= 4) onMove(id)
      }}>
        <mesh>
          <circleGeometry args={[.29, 32]} />
          <meshBasicMaterial color="#211d17" transparent opacity={.35} depthWrite={false} />
        </mesh>
        <mesh position-z={.002}>
          <ringGeometry args={[.19, .24, 32]} />
          <meshBasicMaterial color="#fff6df" toneMapped={false} />
        </mesh>
      </group>
    )
  })}</>
}
