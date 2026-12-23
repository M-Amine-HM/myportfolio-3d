import { useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'

import { otherProjects } from '../data/stops.js'

const covers = import.meta.glob('../assets/covers/*.webp', { eager: true, import: 'default' })
const COLUMNS = 4
const W = 0.92
const H = W * (9 / 16)
const GAP = 0.09

function Tile({ project, x, y, onOpen }) {
    const ref = useRef()
    const [hovered, setHovered] = useState(false)
    const map = useTexture(covers[`../assets/covers/${project.id}.webp`], (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
    })
    useFrame((_, delta) => {
        ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, hovered ? 0.14 : 0, 10, delta)
    })
    return (
        <group
            ref={ref}
            position={[x, y, 0]}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onClick={(e) => onOpen(e, project)}
        >
            <mesh position-z={-0.02}>
                <boxGeometry args={[W + 0.03, H + 0.03, 0.03]} />
                <meshStandardMaterial color="#10171a" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh>
                <planeGeometry args={[W, H]} />
                <meshBasicMaterial map={map} toneMapped={false} color={hovered ? '#ffffff' : '#c4c4c4'} />
            </mesh>
        </group>
    )
}

export default function ArchiveStation({ onOpen }) {
    const narrow = useThree((s) => s.size.width < 900)
    const rows = Math.ceil(otherProjects.length / COLUMNS)
    return (
        <group position={[0, 1.65, -0.6]} scale={narrow ? 0.82 : 1}>
            {otherProjects.map((project, i) => {
                const row = Math.floor(i / COLUMNS)
                const inRow = Math.min(COLUMNS, otherProjects.length - row * COLUMNS)
                return (
                    <Tile
                        key={project.id}
                        project={project}
                        x={((i % COLUMNS) - (inRow - 1) / 2) * (W + GAP)}
                        y={((rows - 1) / 2 - row) * (H + GAP)}
                        onOpen={onOpen}
                    />
                )
            })}
        </group>
    )
}
