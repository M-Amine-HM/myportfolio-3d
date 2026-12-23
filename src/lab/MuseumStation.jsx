import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

import { rooms, walls } from '../data/rooms.js'
import Plinth from './Plinth.jsx'
import { isNear, reducedMotion } from './scroll.js'

// The museum's real floor plan, 42 m wide, shown as an architect's model with the roof off.
const SCALE = 2.5 / 42
const WALL = 2.6 // real walls are 4 m; lowered so the rooms stay visible
const list = Object.entries(rooms)
const VISITORS = 14

function Walls() {
    const ref = useRef()
    useLayoutEffect(() => {
        const m = new THREE.Matrix4()
        walls.forEach(([x, z, sx, sz], i) => {
            m.makeScale(sx, WALL, sz).setPosition(x, WALL / 2, z)
            ref.current.setMatrixAt(i, m)
        })
        ref.current.instanceMatrix.needsUpdate = true
    }, [])
    return (
        <instancedMesh ref={ref} args={[undefined, undefined, walls.length]} frustumCulled={false}>
            <boxGeometry />
            <meshStandardMaterial color="#c5d2d6" roughness={0.7} />
        </instancedMesh>
    )
}

function Room({ name, room, open }) {
    const floor = useRef()
    const pictures = useRef()
    const glow = useRef(0)
    const color = useMemo(() => new THREE.Color(room.color), [room.color])
    useFrame((_, delta) => {
        glow.current = THREE.MathUtils.damp(glow.current, open ? 1 : 0, 5, Math.min(delta, 0.1))
        floor.current.color.copy(color).multiplyScalar(0.09 + 0.6 * glow.current)
        pictures.current.children.forEach((frame) => {
            frame.scale.setScalar(1 + 0.45 * glow.current)
            frame.material.color.copy(color).multiplyScalar(0.55 + 0.75 * glow.current)
        })
    })
    return (
        <group name={name}>
            <mesh rotation-x={-Math.PI / 2} position={[room.x, 0.05, room.z]}>
                <planeGeometry args={[room.w, room.d]} />
                <meshBasicMaterial ref={floor} toneMapped={false} />
            </mesh>
            <group ref={pictures}>
                {room.frames.map(({ x, z, rotation }) => (
                    <mesh key={`${x},${z}`} position={[x, 1.9, z]} rotation-y={rotation}>
                        <boxGeometry args={[2.3, 1.7, 0.3]} />
                        <meshBasicMaterial toneMapped={false} />
                    </mesh>
                ))}
            </group>
        </group>
    )
}

function Visitors({ open }) {
    const group = useRef()
    const people = useMemo(
        () =>
            Array.from({ length: VISITORS }, (_, i) => ({
                x: -17 + ((i * 7.3) % 34),
                z: -4 + ((i * 3.7) % 8),
                phase: i * 1.7,
                visits: i % 2 === 0,
            })),
        [],
    )
    useFrame(({ clock }, delta) => {
        if (!isNear('project-17')) return
        const room = rooms[open]
        const side = Math.sign(room.z)
        const t = reducedMotion ? 0 : clock.elapsedTime
        group.current.children.forEach((figure, i) => {
            const p = people[i]
            let x = p.x + Math.sin(t * 0.25 + p.phase) * 3
            let z = p.z + Math.cos(t * 0.2 + p.phase) * 1.5
            const now = figure.position
            if (p.visits) {
                // Half of the visitors go to the open room, through its door.
                const insideNow = Math.abs(now.z) > 7
                const home = insideNow && Math.sign(now.z) === side && Math.abs(now.x - room.x) < 7
                if (home || (Math.abs(now.x - room.x) < 1 && !insideNow)) {
                    x = home && Math.abs(now.z) > 9 ? room.x + Math.sin(t * 0.3 + p.phase) * 4.5 : room.x
                    z = home && Math.abs(now.z) > 9 ? room.z + Math.cos(t * 0.24 + p.phase) * 3.5 : side * 10
                } else if (insideNow) {
                    // Leave the previous room by its door first.
                    const door = Math.round(now.x / 14) * 14
                    x = door
                    z = Math.abs(now.x - door) < 0.9 ? 0 : now.z
                } else {
                    x = room.x
                    z = p.z
                }
            }
            const dx = x - now.x
            const dz = z - now.z
            const distance = Math.hypot(dx, dz)
            const step = Math.min(distance, 5 * Math.min(delta, 0.1))
            if (distance > 0.001) {
                now.x += (dx / distance) * step
                now.z += (dz / distance) * step
            }
        })
    })
    return (
        <group ref={group}>
            {people.map((p, i) => (
                <mesh key={i} position={[p.x, 0.95, p.z]}>
                    <capsuleGeometry args={[0.36, 1.05, 4, 10]} />
                    <meshStandardMaterial color="#f4f7f8" emissive="#f4f7f8" emissiveIntensity={0.25} />
                </mesh>
            ))}
        </group>
    )
}

export default function MuseumStation({ choice }) {
    return (
        <>
            <Plinth size={[1.7, 0.6, 1]} />
            <mesh position={[0, 0.8, -0.1]}>
                <boxGeometry args={[1.1, 0.5, 0.35]} />
                <meshStandardMaterial color="#2a363b" metalness={0.4} roughness={0.5} />
            </mesh>
            <group position={[0, 1.32, 0.05]} rotation-x={0.85} scale={SCALE}>
                <mesh position-y={-0.75}>
                    <boxGeometry args={[44.5, 1.5, 44.5]} />
                    <meshStandardMaterial color="#1b2529" metalness={0.5} roughness={0.45} />
                </mesh>
                <Walls />
                {list.map(([name, room]) => (
                    <Room key={name} name={name} room={room} open={choice === name} />
                ))}
                <Visitors open={choice} />
            </group>
        </>
    )
}
