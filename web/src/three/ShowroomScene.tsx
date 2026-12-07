import { CameraControls, Environment, Lightformer } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import {
  eyeHeight, firstStreetNode, roomDoorways, roomOffsets, streetNodes,
} from '../content/showroom'
import type { RoomId, StreetNode } from '../content/showroom'
import { RoomContents } from './RoomContents'
import { ShowroomNodes } from './ShowroomNodes'
import type { ShowroomProps } from './Showroom3D'

const roomIds = Object.keys(roomOffsets) as RoomId[]
const minFov = 35
const maxFov = 65
const maxPitch = MathUtils.degToRad(84)
const rotationSpeed = -.5
const focalDistance = .1
const travelSeconds = .72

type Pose = { x: number; z: number; yaw: number; pitch: number }
type Pointer = { x: number; y: number }

function poseAt(node: StreetNode): Pose {
  const [x, y, z] = node.position
  const [lookX, lookY, lookZ] = node.initialLookAt
  const dx = lookX - x
  const dz = lookZ - z
  return {
    x, z,
    yaw: Math.atan2(dx, -dz),
    pitch: Math.atan2(lookY - y, Math.hypot(dx, dz)),
  }
}

function span(pointers: Map<number, Pointer>) {
  const [first, second] = pointers.values()
  return first && second ? Math.hypot(first.x - second.x, first.y - second.y) : 0
}

export function ShowroomScene({ nodeId, onMove, onSelect }: Omit<ShowroomProps, 'onUnavailable'>) {
  const reducedMotion = useReducedMotion()
  const controls = useRef<CameraControls>(null)
  const pose = useRef(poseAt(streetNodes[firstStreetNode]))
  const travel = useRef<{ from: Pose; to: Pose; elapsed: number }>()
  const previousNode = useRef<ShowroomProps['nodeId']>()
  const targetFov = useRef(60)
  const focalPoint = useRef(new Vector3())
  const appliedPose = useRef<Pose>()
  const { camera, gl, invalidate } = useThree()
  const canvas = gl.domElement

  useLayoutEffect(() => {
    gl.shadowMap.needsUpdate = true
    invalidate()
  }, [gl, invalidate])

  useLayoutEffect(() => {
    if (previousNode.current === nodeId && !(reducedMotion && travel.current)) return
    const next = poseAt(streetNodes[nodeId])
    const from = pose.current
    if (!previousNode.current || reducedMotion) {
      pose.current = next
      travel.current = undefined
    } else {
      // Take the shorter turn across the ±π boundary.
      next.yaw = from.yaw + Math.atan2(Math.sin(next.yaw - from.yaw), Math.cos(next.yaw - from.yaw))
      travel.current = { from: { ...from }, to: next, elapsed: 0 }
    }
    previousNode.current = nodeId
    canvas.dataset.node = nodeId
    canvas.dataset.cameraMoving = String(Boolean(travel.current))
    invalidate()
  }, [nodeId, reducedMotion, canvas, invalidate])

  useEffect(() => {
    const pointers = new Map<number, Pointer>()
    let start: Pointer | undefined
    let dragged = false

    const zoom = (amount: number) => {
      targetFov.current = MathUtils.clamp(targetFov.current + amount, minFov, maxFov)
      invalidate()
    }
    const look = (yaw: number, pitch: number) => {
      if (travel.current) return
      pose.current.yaw += yaw
      pose.current.pitch = MathUtils.clamp(pose.current.pitch + pitch, -maxPitch, maxPitch)
      invalidate()
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      const point = { x: event.clientX, y: event.clientY }
      if (!pointers.size) {
        start = point
        dragged = Boolean(travel.current)
      } else {
        dragged = true
      }
      pointers.set(event.pointerId, point)
      canvas.setPointerCapture(event.pointerId)
    }
    const onPointerMove = (event: PointerEvent) => {
      const point = pointers.get(event.pointerId)
      if (!point) return
      const dx = event.clientX - point.x
      const dy = event.clientY - point.y
      const before = span(pointers)
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (pointers.size > 1) {
        const after = span(pointers)
        if (before > 0 && after > 0) zoom(-Math.log(after / before) * 44)
        return
      }
      if (!dragged && start && Math.hypot(event.clientX - start.x, event.clientY - start.y) <= 4) return
      dragged = true
      const radiansPerPixel = 2 * Math.PI * rotationSpeed / Math.min(canvas.clientWidth, canvas.clientHeight)
      look(dx * radiansPerPixel, -dy * radiansPerPixel)
    }
    const onPointerEnd = (event: PointerEvent) => {
      if (event.type === 'pointercancel') dragged = true
      pointers.delete(event.pointerId)
    }
    const onClick = (event: MouseEvent) => {
      if (dragged || travel.current) event.stopPropagation()
    }
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1
      zoom(event.deltaY * unit * .045)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const turn = MathUtils.degToRad(12)
      switch (event.key) {
        case 'ArrowLeft': look(-turn, 0); break
        case 'ArrowRight': look(turn, 0); break
        case 'ArrowUp': look(0, turn); break
        case 'ArrowDown': look(0, -turn); break
        case '+': case '=': zoom(-4); break
        case '-': case '−': zoom(4); break
        default: return
      }
      event.preventDefault()
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerEnd)
    canvas.addEventListener('pointercancel', onPointerEnd)
    canvas.addEventListener('lostpointercapture', onPointerEnd)
    canvas.addEventListener('click', onClick, true)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('keydown', onKeyDown)
    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerEnd)
      canvas.removeEventListener('pointercancel', onPointerEnd)
      canvas.removeEventListener('lostpointercapture', onPointerEnd)
      canvas.removeEventListener('click', onClick, true)
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('keydown', onKeyDown)
    }
  }, [canvas, invalidate])

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, .05)
    const movement = travel.current
    if (movement) {
      movement.elapsed += delta
      const t = MathUtils.smoothstep(movement.elapsed, 0, travelSeconds)
      const { from, to } = movement
      pose.current = {
        x: MathUtils.lerp(from.x, to.x, t),
        z: MathUtils.lerp(from.z, to.z, t),
        yaw: MathUtils.lerp(from.yaw, to.yaw, t),
        pitch: MathUtils.lerp(from.pitch, to.pitch, t),
      }
      if (t === 1) {
        travel.current = undefined
        canvas.dataset.cameraMoving = 'false'
      } else invalidate()
    }

    const { x, z, yaw, pitch } = pose.current
    const horizontal = Math.cos(pitch) * focalDistance
    focalPoint.current.set(
      x + Math.sin(yaw) * horizontal,
      eyeHeight + Math.sin(pitch) * focalDistance,
      z - Math.cos(yaw) * horizontal,
    )
    // Rotate the look direction, keeping the eye on the node rather than orbiting the target.
    const control = controls.current
    const previous = appliedPose.current
    if (control && (!previous || x !== previous.x || z !== previous.z || yaw !== previous.yaw || pitch !== previous.pitch)) {
      const target = focalPoint.current
      void control.setLookAt(x, eyeHeight, z, target.x, target.y, target.z, false)
      control.update(0)
      appliedPose.current = { x, z, yaw, pitch }
    }

    if (camera instanceof PerspectiveCamera && camera.fov !== targetFov.current) {
      const difference = targetFov.current - camera.fov
      camera.fov = reducedMotion || Math.abs(difference) < .05
        ? targetFov.current
        : camera.fov + difference * (1 - Math.exp(-delta * 18))
      camera.updateProjectionMatrix()
      if (camera.fov !== targetFov.current) invalidate()
    }
  })

  return <>
    <color attach="background" args={['#b5a996']} />
    <Environment resolution={64} frames={1}>
      <Lightformer form="rect" intensity={1.4} color="#f5f8ff" position={[-4, 3, 0]} scale={[3, 4]} target={[0, 1, 0]} />
      <Lightformer form="rect" intensity={.55} color="#fff9ec" position={[3, 4, 4]} scale={[4, 4]} target={[0, 0, 0]} />
    </Environment>
    <hemisphereLight args={['#fff5e6', '#c7b9a3', 1.2]} />
    <directionalLight position={[3, 2.5, 1.8]} color="#fff8ee" intensity={1.25} castShadow
      shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-9} shadow-camera-right={13}
      shadow-camera-top={7} shadow-camera-bottom={-6} shadow-normalBias={.025} shadow-bias={-.0002} />
    {roomIds.map(room => (
      <group key={room} position={roomOffsets[room]} onClick={event => event.stopPropagation()}>
        <pointLight position={[.25, 2.43, .15]} color={room === 'bano' ? "#edf5ff" : "#fff3df"} intensity={12} distance={7} />
        <RoomContents room={room} openWalls={roomDoorways[room]} onProductSelect={id => {
          if (!travel.current) onSelect(id)
        }} />
      </group>
    ))}
    <ShowroomNodes node={streetNodes[nodeId]} onMove={id => {
      if (!travel.current) onMove(id)
    }} />
    <CameraControls ref={controls} enabled={false} azimuthRotateSpeed={rotationSpeed}
      polarRotateSpeed={rotationSpeed} truckSpeed={0} dollySpeed={0} minDistance={focalDistance} />
  </>
}
