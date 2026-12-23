import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

import shapChart from '../assets/projects/maintenance_shap.webp'
import { machines } from '../data/machines.js'
import MachineReadout from './MachineReadout.jsx'
import { buildFrame, buildHousing, buildRotor, buildShaft, buildStator, buildTool, buildWindings } from './motor.js'
import { isNear, reducedMotion } from './scroll.js'
import Screen from './Screen.jsx'

// How hot each part gets in each failure (0 to 1).
const HEAT = {
    Healthy: { housing: 0, stator: 0, windings: 0, tool: 0 },
    Heat: { housing: 0.34, stator: 0.75, windings: 0.8, tool: 0.1 },
    Power: { housing: 0, stator: 0.12, windings: 1, tool: 0 },
    Overstrain: { housing: 0, stator: 0, windings: 0, tool: 1 },
}
const SHAKE = { Healthy: 0, Heat: 0.0015, Power: 0.003, Overstrain: 0.007 }

// Hot metal: black, dull red, orange, then yellow.
const RAMP = [new THREE.Color('#000000'), new THREE.Color('#7a0c02'), new THREE.Color('#ff4208'), new THREE.Color('#ff9a2e')]
function glow(target, heat) {
    const x = THREE.MathUtils.clamp(heat, 0, 1) * (RAMP.length - 1)
    const i = Math.min(Math.floor(x), RAMP.length - 2)
    return target.lerpColors(RAMP[i], RAMP[i + 1], x - i)
}

const BURNT = new THREE.Color('#1c0d0a')

const metal = (color, metalness, roughness) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: 1.6, userData: { cold: color } })

function Motor({ machine }) {
    const body = useRef()
    const spinning = useRef()
    const light = useRef()
    const heat = useRef({ housing: 0, stator: 0, windings: 0, tool: 0 })
    const speed = useRef(0)

    const parts = useMemo(
        () => ({
            housing: { geometry: buildHousing(), material: metal('#6f8a93', 0.35, 0.45) },
            frame: { geometry: buildFrame(), material: metal('#aab8bd', 0.75, 0.35) },
            stator: { geometry: buildStator(), material: metal('#59666b', 0.6, 0.5) },
            windings: { geometry: buildWindings(), material: metal('#c46a35', 0.7, 0.35) },
            rotor: { geometry: buildRotor(), material: metal('#dfe7e9', 0.6, 0.35) },
            shaft: { geometry: buildShaft(), material: metal('#8b999e', 0.75, 0.35) },
            tool: { geometry: buildTool(), material: metal('#c9d3d6', 0.8, 0.28) },
        }),
        [],
    )
    useEffect(
        () => () =>
            Object.values(parts).forEach(({ geometry, material }) => {
                geometry.dispose()
                material.dispose()
            }),
        [parts],
    )

    useFrame(({ clock }, delta) => {
        if (!isNear('project-14')) return
        const t = clock.elapsedTime
        const step = Math.min(delta, 0.1)
        for (const [name, goal] of Object.entries(HEAT[machine])) {
            // Metal warms up slowly and cools a little faster.
            const rate = goal > heat.current[name] ? 1.1 : 2.2
            heat.current[name] = THREE.MathUtils.damp(heat.current[name], goal, rate, step)
            // Too much power makes the coils surge rather than glow evenly.
            const surge = machine === 'Power' && name === 'windings' && !reducedMotion ? 0.82 + 0.18 * Math.sin(t * 9) : 1
            const { material } = parts[name]
            glow(material.emissive, heat.current[name] * surge)
            // The painted colour burns off, otherwise red light on pale metal turns pink.
            material.color.set(material.userData.cold).lerp(BURNT, Math.min(heat.current[name] * 2.2, 0.92))
        }
        const { stator, windings, tool } = heat.current
        const inside = Math.max(stator, windings)
        light.current.intensity = Math.max(inside, tool) * 2.4
        light.current.position.z = tool > inside ? 1.15 : 0

        if (reducedMotion) return
        // About 1/25 of the real speed: at full speed the eye would only see a blur.
        speed.current = THREE.MathUtils.damp(speed.current, (machines[machine].rpm / 60 / 25) * Math.PI * 2, 2, step)
        spinning.current.rotation.z += speed.current * step
        const shake = SHAKE[machine]
        body.current.position.set(Math.sin(t * 71) * shake, Math.sin(t * 93) * shake, 0)
    })

    return (
        <group ref={body}>
            {['housing', 'frame', 'stator', 'windings'].map((name) => (
                <mesh key={name} {...parts[name]} />
            ))}
            <group ref={spinning}>
                {['rotor', 'shaft', 'tool'].map((name) => (
                    <mesh key={name} {...parts[name]} />
                ))}
            </group>
            <pointLight ref={light} color="#ff6a1f" intensity={0} distance={3.5} decay={2} position={[-0.75, 0.3, 0]} />
        </group>
    )
}

export default function MotorStation({ choice: machine }) {
    return (
        <>
            <RoundedBox args={[2.8, 0.6, 1.25]} radius={0.04} position={[0.12, 0.3, 0]}>
                <meshStandardMaterial color="#34444b" metalness={0.25} roughness={0.5} />
            </RoundedBox>
            <mesh position={[0.12, 0.615, 0]}>
                <boxGeometry args={[2.5, 0.03, 0.95]} />
                <meshStandardMaterial color="#46565c" metalness={0.8} roughness={0.35} />
            </mesh>
            {/* The part being milled, held in a block under the tool */}
            <mesh position={[1.27, 0.91, 0]}>
                <boxGeometry args={[0.36, 0.58, 0.46]} />
                <meshStandardMaterial color="#93a3a8" metalness={0.7} roughness={0.4} />
            </mesh>
            <group position={[-0.12, 1.28, 0]} rotation-y={Math.PI / 2} scale={1.13}>
                <Motor machine={machine} />
            </group>
            <mesh position={[0.1, 1.25, 0]} visible={false}>
                <boxGeometry args={[2.5, 1.2, 1]} />
            </mesh>
            <MachineReadout machine={machine} height={1.25} position={[-1.85, 2.1, -1.1]} rotation-y={0.32} />
            <Screen image={shapChart} aspect={1000 / 713} height={1.15} position={[1.7, 2.2, -1.1]} rotation-y={-0.32} />
        </>
    )
}
