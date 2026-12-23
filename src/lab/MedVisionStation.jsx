import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

import resultScreen from '../assets/projects/medvisionai6.webp'
import reportScreen from '../assets/projects/medvisionai8.webp'
import { findings } from '../data/stops.js'
import { buildAirways, buildBones, buildLungs } from './chest.js'
import { isNear, reducedMotion } from './scroll.js'
import Screen from './Screen.jsx'
import { createXrayMaterial, xrayUniforms } from './xrayMaterial.js'

const FILM = '#a9d3e0'

function Chest({ finding }) {
    const group = useRef()
    const plane = useRef()

    const parts = useMemo(
        () => [
            { geometry: buildLungs(), material: createXrayMaterial({ tint: '#5f9fb8', edge: 1.7, fill: 0.07, gain: 0.24, heat: 0.6 }) },
            { geometry: buildAirways(), material: createXrayMaterial({ tint: '#8cc4d6', edge: 1, fill: 0.15, gain: 0.16, heat: 0.5 }) },
            { geometry: buildBones(), material: createXrayMaterial({ tint: FILM, edge: 1.2, fill: 0.14, gain: 0.36, heat: 0.1 }) },
        ],
        [],
    )
    useEffect(
        () => () =>
            parts.forEach(({ geometry, material }) => {
                geometry.dispose()
                material.dispose()
            }),
        [parts],
    )

    useFrame(({ clock, pointer }, delta) => {
        if (!isNear('project-2')) return
        const t = clock.elapsedTime
        const spots = findings[finding]
        const strength = xrayUniforms.uStrength.value
        for (let i = 0; i < 3; i++) {
            const target = spots[i]
            const now = strength.getComponent(i)
            const slot = xrayUniforms.uSpots.value[i]
            const moved = target && (slot.x !== target[0] || slot.y !== target[1])
            // Fade a region out where it is before it lights up somewhere else.
            strength.setComponent(i, THREE.MathUtils.damp(now, target && !moved ? 1 : 0, 5, delta))
            if (moved && now < 0.03) slot.set(...target)
        }

        const scan = reducedMotion ? -0.2 : 0.1 + 0.88 * Math.cos(t * 0.7)
        xrayUniforms.uScan.value = scan
        plane.current.position.y = scan
        const turn = reducedMotion ? -0.25 : Math.sin(t * 0.3) * 0.42 + pointer.x * 0.25
        group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, turn, 3, delta)
    })

    return (
        <group ref={group}>
            {parts.map(({ geometry, material }, i) => (
                <mesh key={i} geometry={geometry} material={material} />
            ))}
            <group ref={plane} rotation-x={-Math.PI / 2}>
                <mesh>
                    <ringGeometry args={[0.785, 0.803, 128]} />
                    <meshBasicMaterial color={FILM} toneMapped={false} side={THREE.DoubleSide} />
                </mesh>
                <mesh>
                    <circleGeometry args={[0.795, 64]} />
                    <meshBasicMaterial
                        color={FILM}
                        transparent
                        opacity={0.035}
                        depthWrite={false}
                        side={THREE.DoubleSide}
                        blending={THREE.AdditiveBlending}
                    />
                </mesh>
            </group>
        </group>
    )
}

export default function MedVisionStation({ choice: finding }) {
    return (
        <>
            <mesh position-y={0.2}>
                <cylinderGeometry args={[0.92, 0.98, 0.4, 72]} />
                <meshStandardMaterial color="#34444b" metalness={0.25} roughness={0.5} />
            </mesh>
            <mesh position-y={0.401} rotation-x={-Math.PI / 2}>
                <ringGeometry args={[0.8, 0.825, 96]} />
                <meshBasicMaterial color={FILM} toneMapped={false} />
            </mesh>
            {/* Clicks would slip between the ribs: this unseen cylinder catches them. */}
            <mesh position-y={1.6} visible={false}>
                <cylinderGeometry args={[0.8, 0.8, 2.2, 12]} />
            </mesh>
            <group position-y={1.62} scale={1.12}>
                <Chest finding={finding} />
            </group>
            <Screen image={resultScreen} aspect={872 / 793} height={1.35} position={[-1.95, 1.55, -0.75]} rotation-y={0.38} />
            <Screen image={reportScreen} aspect={670 / 792} height={1.35} position={[1.8, 1.55, -0.75]} rotation-y={-0.38} />
        </>
    )
}
