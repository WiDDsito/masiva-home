import { RoundedBox } from '@react-three/drei'
import type { ReactNode } from 'react'
import { DoubleSide, Vector2 } from 'three'
import type { ShowroomProps } from './Showroom3D'
import { roomDepth, roomWidth } from '../content/showroom'
import type { Doorways, RoomId } from '../content/showroom'
import { Alferez, BathRack, DiningIrene, Escanor, Fabela, FloatingShelves, Kevin, Panel, Runa } from './CatalogFurniture'
import { CeramicFloor, Fabric, Contact, Wood } from './StudioMaterials'

function Cushion({ at, size, color = '#d7cdbf' }: { at:[number,number,number]; size:[number,number,number]; color?:string }) {
  return <RoundedBox args={size} position={at} radius={.065} smoothness={3} castShadow receiveShadow><Fabric color={color} /></RoundedBox>
}
function Vase({ at, color = '#ece7dc', scale = 1 }: {at:[number,number,number];color?:string;scale?:number}) {
  return <group position={at} scale={scale}>
    <mesh position-y={.085} castShadow><cylinderGeometry args={[.04,.065,.17,20]} /><meshStandardMaterial color={color} roughness={.5} /></mesh>
    <mesh position-y={.2} castShadow><cylinderGeometry args={[.023,.04,.08,20]} /><meshStandardMaterial color={color} roughness={.5} /></mesh>
  </group>
}
function Plant({ at, scale = 1 }: { at:[number,number,number];scale?:number }) {
  return <group position={at} scale={scale}>
    <mesh position-y={.12} castShadow><cylinderGeometry args={[.1,.075,.24,20]} /><meshStandardMaterial color="#e4ded2" roughness={.8} /></mesh>
    {Array.from({length:7},(_,i)=><group key={i} rotation-y={i*.9}>
      <mesh position={[.055,.35,.02]} rotation-z={-.35}><cylinderGeometry args={[.003,.004,.35,5]} /><meshStandardMaterial color="#5f6544" /></mesh>
      <mesh position={[.1,.48,.02]} scale={[.1,.2,.025]} rotation-z={-.45}><sphereGeometry args={[1,10,8]} /><meshStandardMaterial color={i%2?'#666e4b':'#7d8359'} roughness={.85} /></mesh>
    </group>)}
  </group>
}
function Chair({ x, z, turn = 0 }: {x:number;z:number;turn?:number}) {
  return <group position={[x,0,z]} rotation-y={turn}>
    <Cushion at={[0,.46,0]} size={[.45,.09,.43]} />
    <Cushion at={[0,.72,-.18]} size={[.45,.47,.08]} color="#c6b69e" />
    {[-.17,.17].flatMap(x=>[-.16,.16].map(z=><Panel key={`${x}-${z}`} at={[x,.23,z]} size={[.035,.46,.035]} finish="darkWood" />))}
  </group>
}
const ceilingY = 2.8
const wallThickness = .1
const doorWidth = 1
const doorHeight = 2.28

function Wall({ length, doorway, color }: { length: number; doorway?: number; color: string }) {
  const edge = length / 2
  const segments = doorway === undefined
    ? [{ start: -edge, end: edge, bottom: 0 }]
    : [
        { start: -edge, end: doorway - doorWidth / 2, bottom: 0 },
        { start: doorway + doorWidth / 2, end: edge, bottom: 0 },
        { start: doorway - doorWidth / 2, end: doorway + doorWidth / 2, bottom: doorHeight },
      ]
  return <>{segments.map(({ start, end, bottom }) => {
    const center = (start + end) / 2
    const width = end - start
    return (
      <group key={center}>
        <mesh position={[center, (ceilingY + bottom) / 2, 0]} receiveShadow>
          <boxGeometry args={[width, ceilingY - bottom, wallThickness]} />
          <meshStandardMaterial color={color} roughness={.95} />
        </mesh>
        {bottom === 0 && <Panel at={[center, .045, .054]} size={[width, .09, .018]} finish="ivory" />}
      </group>
    )
  })}</>
}

function Architecture({ room, openWalls }: { room: RoomId; openWalls: Doorways }) {
  const isBath = room === 'bano'
  const wallColor = isBath ? '#e0e2df' : room === 'dormitorio' ? '#e0dfd8' : '#e5e0d5'
  const sideColor = isBath ? wallColor : '#e8e4da'
  return <>
    <Panel at={[0, -.04, 0]} size={[roomWidth, .08, roomDepth]} />
    {isBath ? (
      <mesh position-y={.0005} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[roomWidth, roomDepth]} />
        <CeramicFloor />
      </mesh>
    ) : Array.from({ length: 20 }, (_, i) => {
      const plank = roomWidth / 20
      const x = (i + .5) * plank - roomWidth / 2
      return <mesh key={i} position={[x, .0005, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[plank - .002, roomDepth]} />
        <Wood color={i % 3 === 0 ? '#e4d5b9' : '#e9dcc3'} />
      </mesh>
    })}
    <mesh position={[0, ceilingY + .04, 0]} receiveShadow>
      <boxGeometry args={[roomWidth, .08, roomDepth]} />
      <meshStandardMaterial color="#f3eee5" roughness={1} />
    </mesh>
    <group position-z={-roomDepth / 2 + (openWalls.back === undefined ? 0 : .025)}>
      <Wall length={roomWidth + wallThickness} doorway={openWalls.back} color={wallColor} />
    </group>
    <group position-z={roomDepth / 2 - (openWalls.front === undefined ? 0 : .025)} rotation-y={Math.PI}>
      <Wall length={roomWidth + wallThickness} doorway={openWalls.front === undefined ? undefined : -openWalls.front} color={wallColor} />
    </group>
    <group position-x={-roomWidth / 2 + (openWalls.left === undefined ? 0 : .025)} rotation-y={Math.PI / 2}>
      <Wall length={roomDepth} doorway={openWalls.left === undefined ? undefined : -openWalls.left} color={sideColor} />
    </group>
    <group position-x={roomWidth / 2 - (openWalls.right === undefined ? 0 : .025)} rotation-y={-Math.PI / 2}>
      <Wall length={roomDepth} doorway={openWalls.right} color={sideColor} />
    </group>
    {openWalls.left === undefined && <>
      <mesh position={[-2.591, 1.65, -.3]} rotation-y={Math.PI / 2}><planeGeometry args={[1.5, 1.65]} /><meshBasicMaterial color="#f6f3e7" /></mesh>
      {[-1.03, .43].map(z => <Panel key={z} at={[-2.57, 1.65, z]} size={[.045, 1.72, .035]} finish="ivory" />)}
      {[.83, 2.47].map(y => <Panel key={y} at={[-2.57, y, -.3]} size={[.045, .035, 1.5]} finish="ivory" />)}
      <Panel at={[-2.55, 1.65, -.3]} size={[.045, 1.65, .025]} finish="ivory" />
      {[-1.2, .6].flatMap(edge => Array.from({ length: 7 }, (_, i) => (
        <mesh key={`${edge}-${i}`} position={[-2.45, 1.3, edge + i * .055]} castShadow>
          <cylinderGeometry args={[.045, .055, 2.6, 12]} /><Fabric color="#e8e2d7" />
        </mesh>
      )))}
    </>}
    {!isBath && <group position={[-.6, 1.8, -1.98]}>
      <Panel at={[0, 0, 0]} size={[1.15, .75, .025]} finish="darkWood" />
      <mesh position-z={.018}><planeGeometry args={[1.08, .68]} /><meshStandardMaterial color="#ded9cf" roughness={1} /></mesh>
      <mesh position={[-.18, 0, .025]}><circleGeometry args={[.21, 32]} /><meshStandardMaterial color="#a59176" roughness={1} /></mesh>
      <mesh position={[.22, -.1, .025]}><planeGeometry args={[.26, .35]} /><meshStandardMaterial color="#6b7774" roughness={1} /></mesh>
    </group>}
  </>
}

const toiletProfile = [
  [.001, 0], [.12, 0], [.14, .018], [.15, .15],
  [.175, .25], [.207, .31], [.215, .36], [.209, .373], [.001, .373],
].map(([radius, height]) => new Vector2(radius, height))

function Porcelain() {
  return <meshStandardMaterial color="#f7f8f8" roughness={.23} metalness={.03} />
}

function Toilet() {
  return <group position={[.22, 0, -1.64]}>
    <mesh position-z={.245} scale-z={1.34} castShadow receiveShadow>
      <latheGeometry args={[toiletProfile, 32]} />
      <Porcelain />
    </mesh>
    <mesh position={[0, .385, .245]} scale={[.216, .029, .288]} castShadow>
      <sphereGeometry args={[1, 32, 16]} />
      <meshStandardMaterial color="#aeb3b4" roughness={.58} />
    </mesh>
    <mesh position={[0, .412, .246]} scale={[.212, .04, .283]} castShadow>
      <sphereGeometry args={[1, 32, 16]} />
      <Porcelain />
    </mesh>
    <RoundedBox position={[0, .575, -.045]} args={[.405, .385, .226]} radius={.06} smoothness={4} castShadow receiveShadow>
      <Porcelain />
    </RoundedBox>
    <Panel at={[0, .773, -.048]} size={[.065, .013, .038]} finish="metal" />
  </group>
}

const basinProfile = [
  [.001, 0], [.14, 0], [.17, .025], [.203, .082], [.204, .103],
  [.188, .103], [.178, .076], [.127, .022], [.001, .018],
].map(([radius, height]) => new Vector2(radius, height))

function BathroomSink() {
  return <group position={[-1.92, 0, -1.7]}>
    <Panel at={[0, .62, 0]} size={[.83, .43, .46]} finish="walnut" />
    {[-.201, .201].map(x => (
      <group key={x}>
        <Panel at={[x, .625, .237]} size={[.395, .368, .025]} finish="walnut" />
        <Panel at={[x, .74, .258]} size={[.13, .012, .018]} finish="metal" />
      </group>
    ))}
    <Panel at={[0, .846, 0]} size={[.87, .034, .5]} finish="ivory" />
    <mesh position={[0, .863, .035]} scale={[1.08, 1, .83]} castShadow receiveShadow>
      <latheGeometry args={[basinProfile, 32]} />
      <Porcelain />
    </mesh>
    <mesh position={[0, .884, .035]}>
      <cylinderGeometry args={[.021, .021, .006, 16]} />
      <meshStandardMaterial color="#a3a5a5" metalness={.8} roughness={.25} />
    </mesh>
    <Panel at={[0, .96, -.17]} size={[.037, .192, .039]} finish="metal" />
    <Panel at={[0, 1.05, -.117]} size={[.034, .033, .142]} finish="metal" />
    <Panel at={[0, 1.56, -.284]} size={[.56, .53, .028]} finish="walnut" />
    <mesh position={[0, 1.56, -.268]}>
      <planeGeometry args={[.523, .493]} />
      <meshStandardMaterial color="#c3cdd0" metalness={.72} roughness={.18} />
    </mesh>
  </group>
}

function BathroomShelf() {
  return <group position={[-1.92, 1.15, -1.88]}>
    <Panel at={[0, 0, 0]} size={[.7, .035, .24]} finish="walnut" />
    <RoundedBox position={[-.18, .058, .01]} args={[.21, .081, .15]} radius={.022} smoothness={2} castShadow>
      <Fabric color="#d5dcd6" />
    </RoundedBox>
    <RoundedBox position={[-.18, .123, .01]} args={[.19, .052, .14]} radius={.019} smoothness={2} castShadow>
      <Fabric color="#eee9de" />
    </RoundedBox>
    <mesh position={[.064, .072, .055]} castShadow>
      <cylinderGeometry args={[.034, .034, .109, 16]} />
      <meshStandardMaterial color="#61796e" roughness={.46} />
    </mesh>
    <Panel at={[.071, .134, .055]} size={[.054, .014, .025]} finish="metal" />
    <mesh position={[.214, .066, .015]} castShadow>
      <cylinderGeometry args={[.049, .041, .097, 16, 1, true]} />
      <meshStandardMaterial color="#ded8c9" roughness={.65} side={DoubleSide} />
    </mesh>
    {[.197, .226].map(x => (
      <Panel key={x} at={[x, .122, .016]} size={[.011, .174, .012]} finish="ivory" turn={x} />
    ))}
  </group>
}

function BathroomShower() {
  return <group position={[1.79, 0, -1.36]}>
    <RoundedBox position-y={.045} args={[1.28, .09, 1.22]} radius={.027} smoothness={2} receiveShadow>
      <Porcelain />
    </RoundedBox>
    <Panel at={[.11, .092, -.21]} size={[.105, .008, .105]} finish="metal" />
    <Panel at={[0, 1.06, -.596]} size={[.187, .064, .063]} finish="metal" />
    <Panel at={[0, 1.625, -.605]} size={[.029, 1.12, .032]} finish="metal" />
    <Panel at={[0, 2.17, -.43]} size={[.027, .028, .38]} finish="metal" />
    <mesh position={[0, 2.14, -.253]} castShadow>
      <cylinderGeometry args={[.112, .112, .029, 24]} />
      <meshStandardMaterial color="#acb0ae" metalness={.86} roughness={.24} />
    </mesh>
    <Panel at={[.334, .1, .592]} size={[.606, .024, .024]} finish="metal" />
    <Panel at={[.632, 1.06, .592]} size={[.023, 1.95, .024]} finish="metal" />
    <Panel at={[.036, 1.06, .592]} size={[.023, 1.95, .024]} finish="metal" />
    <mesh position={[.334, 1.06, .592]}>
      <boxGeometry args={[.58, 1.91, .012]} />
      <meshPhysicalMaterial color="#a4c4c7" transparent opacity={.2} roughness={.15} depthWrite={false} />
    </mesh>
    <Panel at={[.325, 2.025, .592]} size={[.63, .024, .024]} finish="metal" />
  </group>
}

function BathDetails() {
  return <>
    <group position={[-1.05, 1.19, -1.971]}>
      <mesh>
        <planeGeometry args={[.55, .77]} />
        <meshStandardMaterial color="#a0a29c" roughness={.72} />
      </mesh>
      {[-.289, .289].map(x => <Panel key={x} at={[x, 0, .055]} size={[.032, .80, .11]} finish="ivory" />)}
      <Panel at={[0, -.386, .079]} size={[.611, .035, .158]} finish="ivory" />
      <Panel at={[0, .395, .058]} size={[.611, .039, .119]} finish="ivory" />
      <mesh position={[0, .371, .058]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[.49, .067]} /><meshBasicMaterial color="#fff4dc" />
      </mesh>
      <Plant at={[.015, -.364, .087]} scale={.37} />
    </group>
    <group position={[.8, 0, -1.47]}>
      <mesh position-y={.144} castShadow>
        <cylinderGeometry args={[.104, .076, .286, 24, 1, true]} />
        <meshStandardMaterial color="#9a9da0" metalness={.76} roughness={.32} side={DoubleSide} />
      </mesh>
      <mesh position-y={.013}>
        <cylinderGeometry args={[.078, .078, .025, 24]} />
        <meshStandardMaterial color="#777c7e" metalness={.65} roughness={.38} />
      </mesh>
    </group>
  </>
}

type ProductSelectHandler = ShowroomProps['onSelect']

function SelectableProduct({ id, onSelect, children }: { id: string; onSelect?: ProductSelectHandler; children: ReactNode }) {
  if (!onSelect) return <>{children}</>

  return <group onClick={event => {
    event.stopPropagation()
    if (event.button === 0 && event.delta <= 4) onSelect(id)
  }}>
    {children}
  </group>
}

export function RoomContents({ room, openWalls, onProductSelect }: { room: RoomId; openWalls: Doorways; onProductSelect?: ProductSelectHandler }) {
  return <>
    <Architecture room={room} openWalls={openWalls} />
    {room==='sala' && <>
      <group position={[-1.55,0,-.2]} rotation-y={Math.PI/2}>
        <Panel at={[0,.15,0]} size={[2.25,.14,.83]} finish="darkWood" />
        <Cushion at={[0,.43,0]} size={[2.2,.43,.85]} />
        {[-.68,0,.68].map(x=><Cushion key={x} at={[x,.72,-.31]} size={[.68,.65,.2]} />)}
        {[-1.04,1.04].map(x=><Cushion key={x} at={[x,.58,0]} size={[.18,.5,.9]} />)}
        {[-.9,.9].flatMap(x=>[-.3,.3].map(z=><Panel key={`${x}-${z}`} at={[x,.065,z]} size={[.045,.13,.045]} finish="darkWood" />))}
      </group>
      <mesh position={[0,.003,.1]} rotation-x={-Math.PI/2} receiveShadow><planeGeometry args={[3.1,2.7]} /><Fabric color="#c2b9a9" /></mesh>
      <Contact at={[-.3,.008,.3]} size={[1.5,.95]} />
      <SelectableProduct id="fabela" onSelect={onProductSelect}>
        <Fabela position={[-.3,0,.3]} />
      </SelectableProduct>
      <group position={[.9,0,-1.7]}>
        <SelectableProduct id="kevin" onSelect={onProductSelect}>
          <Kevin position={[0,0,0]} />
        </SelectableProduct>
        
        <Panel at={[0,1.18,-.19]} size={[1.45,.8,.045]} finish="black" />
        <Vase at={[.74,.51,0]} /><Plant at={[-.76,.51,0]} scale={.5} />
      </group>
      <SelectableProduct id="repisa-flotante" onSelect={onProductSelect}>
        <FloatingShelves position={[2.12, 0, -1.9]} />
      </SelectableProduct>
      <Vase at={[-.35,.403,.25]} scale={.55} color="#6c7168" /><Plant at={[-1.8,0,-1.6]} scale={1.4} />
    </>}
    {room==='comedor' && <>
      <SelectableProduct id="escanor" onSelect={onProductSelect}>
        <Escanor position={[-.7,0,-1.7]} />
      </SelectableProduct>
      <Contact at={[-.7,.006,-1.7]} size={[1.6,.6]} />
      <Vase at={[-.28,1.005,-1.65]} scale={.8} /><Plant at={[-1.15,1.005,-1.65]} scale={.45} />
      <group position={[.4, 0, .4]}>
        <SelectableProduct id="irene-comedor" onSelect={onProductSelect}>
          <DiningIrene position={[0, 0, 0]} />
        </SelectableProduct>
        {[-.5, .5].map(x => <group key={x}>
          <Chair x={x} z={-.75} />
          <Chair x={x} z={.75} turn={Math.PI} />
        </group>)}
        <Vase at={[-.35, .75, -.1]} scale={.75} color="#c1b29a" />
      </group>
    </>}
    {room==='dormitorio' && <>
      <group position={[-1,0,.2]}>
        <SelectableProduct id="alferez" onSelect={onProductSelect}>
          <Alferez position={[0, 0, 0]} />
          <Cushion at={[0, .365, .02]} size={[1.51, .22, 1.86]} color="#ebe5da" />
          <Cushion at={[0, .48, .39]} size={[1.52, .055, 1.08]} color="#666b64" />
          {[-.35, .35].map(x => <Cushion key={x} at={[x, .52, -.55]} size={[.58, .12, .39]} color="#ede8dd" />)}
        </SelectableProduct>
      </group>
      <Contact at={[.75,.006,-1.65]} size={[2.6,.85]} />
      <SelectableProduct id="runa" onSelect={onProductSelect}>
        <Runa position={[.75,0,-1.65]} />
      </SelectableProduct>
      <Panel at={[-2,.31,-.65]} size={[.4,.6,.4]} finish="darkWood" /><Vase at={[-2,.62,-.65]} scale={.7} />
      <Plant at={[2.15,0,.9]} scale={1.3} />
    </>}
    {room === 'bano' && <>
      <Toilet />
      <BathroomSink />
      <BathroomShelf />
      <BathroomShower />
      <SelectableProduct id="anastacio" onSelect={onProductSelect}>
        <BathRack position={[.22, 0, -1.88]} />
      </SelectableProduct>
      <BathDetails />
    </>}
  </>
}
