import { RoundedBox } from '@react-three/drei'
import { useMemo } from 'react'
import { ExtrudeGeometry, Shape } from 'three'
import { Fabric, Wood } from './StudioMaterials'

export type Finish = 'wood' | 'darkWood' | 'walnut' | 'wenge' | 'ivory' | 'black' | 'gray' | 'metal'

const finishes: Record<Finish, { color: string; wood?: boolean }> = {
  wood: { color: '#d1b58e', wood: true },
  darkWood: { color: '#a98762', wood: true },
  walnut: { color: '#70553e', wood: true },
  wenge: { color: '#38312e', wood: true },
  ivory: { color: '#f0ede5' },
  black: { color: '#292925' },
  gray: { color: '#626461' },
  metal: { color: '#b7b8ae' },
}

export function Panel({ at, size, finish = 'wood', turn = 0 }: { at: [number, number, number]; size: [number, number, number]; finish?: Finish; turn?: number }) {
  const { color, wood } = finishes[finish]
  return <mesh position={at} rotation-y={turn} castShadow receiveShadow>
    <boxGeometry args={size} />
    {wood
      ? <Wood color={color} />
      : <meshStandardMaterial color={color} roughness={finish === 'metal' ? .26 : .48}
          metalness={finish === 'metal' ? .75 : .03} envMapIntensity={.65} />}
  </mesh>
}
function Handle({ x, y, z, length = .11, vertical = false, finish = 'black' }: { x: number; y: number; z: number; length?: number; vertical?: boolean; finish?: Finish }) {
  return <Panel at={[x,y,z]} size={vertical ? [.012,length,.018] : [length,.012,.018]} finish={finish} />
}
export interface FurnitureProps { position: [number, number, number] }

/** Fabela: 110 × 40 × 60 cm; black top, open storage, right drawer and four black feet. */
export function Fabela({ position }: FurnitureProps) {
  return <group position={position}>
    <Panel at={[0,.388,0]} size={[1.1,.025,.6]} finish="black" />
    <Panel at={[0,.132,0]} size={[1.1,.025,.58]} finish="darkWood" />
    <Panel at={[-.54,.26,0]} size={[.02,.25,.58]} finish="darkWood" />
    <Panel at={[.54,.26,0]} size={[.02,.25,.58]} finish="darkWood" />
    <Panel at={[0,.26,-.28]} size={[1.06,.25,.02]} finish="darkWood" />
    <Panel at={[.25,.26,0]} size={[.018,.25,.56]} finish="darkWood" />
    <Panel at={[.395,.27,.278]} size={[.265,.18,.022]} finish="darkWood" />
    <Handle x={.395} y={.28} z={.3} />
    {[-.47,.47].flatMap(x=>[-.23,.23].map(z=><group key={`${x}-${z}`} rotation-z={x<0?.1:-.1}><Panel at={[x,.06,z]} size={[.045,.12,.045]} finish="black" /></group>))}
    <Panel at={[-.16,.16,.015]} size={[.31,.025,.2]} finish="black" />
    <Panel at={[-.16,.183,.015]} size={[.29,.015,.19]} finish="ivory" />
  </group>
}
/** Kevin: 200 × 50 × 40 cm; gray doors and drawers, upper open compartments. */
export function Kevin({ position }: FurnitureProps) {
  return <group position={position}>
    <Panel at={[0,.49,0]} size={[2,.02,.4]} />
    <Panel at={[0,.11,0]} size={[2,.025,.4]} />
    <Panel at={[0,.3,-.19]} size={[2,.36,.018]} />
    {[-.99,.99].map(x=><Panel key={x} at={[x,.3,0]} size={[.02,.36,.4]} />)}
    {[-.74,.74].map(x=><Panel key={x} at={[x,.3,.198]} size={[.49,.35,.022]} finish="gray" />)}
    {[-.49,0,.49].map(x=><Panel key={x} at={[x,.3,0]} size={[.016,.36,.38]} />)}
    <Panel at={[0,.295,.01]} size={[.98,.016,.36]} />
    {[-.245,.245].map(x=><Panel key={x} at={[x,.205,.198]} size={[.47,.16,.022]} finish="gray" />)}
    {[-.86,.86].flatMap(x=>[-.13,.13].map(z=><Panel key={`${x}-${z}`} at={[x,.05,z]} size={[.035,.1,.035]} finish="metal" />))}
  </group>
}
function CutPanel({ points, finish }: { points: [number,number][]; finish: 'wood' | 'ivory' }) {
  const geometry = useMemo(() => {
    const shape = new Shape(); points.forEach(([x,y],i)=>i===0?shape.moveTo(x,y):shape.lineTo(x,y)); shape.closePath()
    return new ExtrudeGeometry(shape,{depth:.35,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1,steps:1})
  },[points])
  return <mesh geometry={geometry} position-z={-.175} castShadow receiveShadow>{finish==='wood'?<Wood color="#fbf4db" />:<meshStandardMaterial color="#eeeae2" roughness={.38} envMapIntensity={.5} />}</mesh>
}
const escanorUpper: [number,number][] = [[-.65,.38],[-.23,.38],[.04,.63],[.65,.63],[.65,1],[-.65,1]]
const escanorLower: [number,number][] = [[-.65,0],[.65,0],[.65,.5],[.04,.5],[-.23,.25],[-.65,.25]]
/** Escanor: 130 × 100 × 35 cm; stepped white base and diagonal wood volume. */
export function Escanor({ position }: FurnitureProps) {
  return <group position={position}>
    <CutPanel points={escanorUpper} finish="wood" /><CutPanel points={escanorLower} finish="ivory" />
    {[-.48,-.3].map(x=><Panel key={x} at={[x,.315,0]} size={[.012,.13,.19]} finish="ivory" />)}
    <Panel at={[-.215,.705,.178]} size={[.0015,.58,.001]} finish="darkWood" />
    <Panel at={[.215,.82,.178]} size={[.0015,.35,.001]} finish="darkWood" />
    <Panel at={[-.215,.12,.178]} size={[.0015,.23,.001]} finish="gray" />
    <Panel at={[.215,.245,.178]} size={[.0015,.48,.001]} finish="gray" />
  </group>
}
/** Irene: 180 × 75 × 90 cm, wood inset with a black tubular frame. */
export function DiningIrene({ position }: FurnitureProps) {
  return <group position={position}>
    <Panel at={[0, .737, 0]} size={[1.72, .026, .82]} />
    {[-.428, .428].map(z => <Panel key={z} at={[0, .718, z]} size={[1.76, .045, .032]} finish="black" />)}
    {[-.875, .875].map(x => <Panel key={x} at={[x, .718, 0]} size={[.032, .045, .85]} finish="black" />)}
    {[-.878, .878].flatMap(x => [-.428, .428].map(z => (
      <mesh key={x + ':' + z} position={[x, .375, z]} castShadow receiveShadow>
        <cylinderGeometry args={[.022, .022, .75, 16]} />
        <meshStandardMaterial color="#242422" roughness={.46} metalness={.45} />
      </mesh>
    )))}
  </group>
}

/** Alferez: 165 × 90 × 205 cm, black plinth and three wood headboard panels. */
export function Alferez({ position }: FurnitureProps) {
  return <group position={position}>
    <Panel at={[0, .035, 0]} size={[1.59, .07, 1.99]} finish="black" />
    <Panel at={[0, .155, 0]} size={[1.56, .17, 1.96]} finish="black" />
    <Panel at={[0, .205, .995]} size={[1.65, .27, .06]} />
    {[-.795, .795].map(x => <Panel key={x} at={[x, .205, 0]} size={[.06, .27, 1.93]} />)}
    <Panel at={[0, .485, -.995]} size={[1.65, .83, .06]} finish="black" />
    <Panel at={[-.497, .735, -.955]} size={[.65, .33, .04]} />
    {[.653, .823].map(y => <Panel key={y} at={[.333, y, -.955]} size={[.984, .154, .04]} />)}
  </group>
}

/** Runa: 230 × 220 × 50 cm; six fronts, central wood slats and long side handles. */
export function Runa({ position }: FurnitureProps) {
  return <group position={position}>
    <Panel at={[0,1.1,-.24]} size={[2.3,2.2,.02]} finish="darkWood" />
    {[-1.135,1.135].map(x=><Panel key={x} at={[x,1.1,0]} size={[.03,2.2,.5]} finish="darkWood" />)}
    {[.025,2.175].map(y=><Panel key={y} at={[0,y,0]} size={[2.3,.05,.5]} finish="darkWood" />)}
    {[-.94,-.565,.565,.94].map(x=><Panel key={x} at={[x,1.1,.248]} size={[.37,2.08,.025]} finish="ivory" />)}
    <Panel at={[0,1.1,.242]} size={[.745,2.08,.03]} finish="darkWood" />
    {Array.from({length:36},(_,i)=><Panel key={i} at={[-.362+i*.0207,1.1,.265]} size={[.011,2.08,.012]} finish="darkWood" />)}
    {[-.755,.755].map(x=><Handle key={x} x={x} y={.9} z={.283} length={.8} vertical finish="darkWood" />)}
    {[-.04,.04].map(x=><Handle key={x} x={x} y={1.05} z={.286} length={.025} finish="metal" />)}
  </group>
}

/** Carla: two unsupported walnut shelves, each 80 × 20 × 4 cm. */
export function FloatingShelves({ position }: FurnitureProps) {
  return <group position={position}>
    {[1.35, 1.65].map(y => <Panel key={y} at={[0, y, 0]} size={[.8, .04, .2]} finish="walnut" />)}
    <Panel at={[.16, 1.382, .012]} size={[.27, .024, .147]} finish="black" turn={.08} />
    <Panel at={[.15, 1.408, .009]} size={[.24, .028, .14]} finish="ivory" turn={-.055} />
    <Panel at={[-.17, 1.683, .006]} size={[.25, .026, .145]} finish="ivory" turn={.04} />
    <mesh position={[.02, 1.704, .028]} castShadow>
      <cylinderGeometry args={[.037, .036, .068, 16]} />
      <meshStandardMaterial color="#e6ded0" roughness={.82} />
    </mesh>
    <mesh position={[.25, 1.733, .015]} castShadow>
      <cylinderGeometry args={[.036, .041, .126, 16]} />
      <meshStandardMaterial color="#242321" roughness={.78} />
    </mesh>
    {[-.035, 0, .035].map((offset, index) => (
      <mesh key={offset} position={[.25 + offset / 2, 1.845, .015]} rotation-z={offset * 7}>
        <cylinderGeometry args={[.0018, .0018, .13 + index * .012, 5]} />
        <meshStandardMaterial color="#87735c" roughness={.9} />
      </mesh>
    ))}
  </group>
}

/** Anastacio: 62 × 180 × 22 cm, with lower clearance for the toilet. */
export function BathRack({ position }: FurnitureProps) {
  return <group position={position}>
    {[-.3, .3].map(x => <Panel key={x} at={[x, .9, 0]} size={[.02, 1.8, .22]} finish="wenge" />)}
    <Panel at={[0, .22, -.099]} size={[.58, .07, .022]} finish="wenge" />
    <Panel at={[0, 1.34, -.099]} size={[.58, .92, .022]} finish="wenge" />
    {[.89, 1.245, 1.52, 1.79].map(y => <Panel key={y} at={[0, y, 0]} size={[.58, .02, .22]} finish="wenge" />)}
    <Panel at={[0, 1.753, .098]} size={[.58, .074, .022]} finish="wenge" />
    {[-.145, .145].map(x => (
      <group key={x}>
        <Panel at={[x, 1.07, .101]} size={[.284, .34, .018]} finish="wenge" />
        <Handle x={Math.sign(x) * .04} y={1.07} z={.119} length={.21} vertical finish="metal" />
      </group>
    ))}
    <RoundedBox position={[0, 1.293, .004]} args={[.27, .076, .143]} radius={.014} smoothness={2} castShadow>
      <meshStandardMaterial color="#a58b69" roughness={.94} />
    </RoundedBox>
    {[-.136, .136].map(x => [0, 1, 2].map(index => (
      <RoundedBox key={`${x}:${index}`} position={[x, 1.55 + index * .031, .004]}
        args={[.198, .03, .145]} radius={.013} smoothness={2} castShadow>
        <Fabric color={index === 1 ? '#d8d4c8' : '#f0eee6'} />
      </RoundedBox>
    )))}
  </group>
}
