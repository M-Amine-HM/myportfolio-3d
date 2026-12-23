import { useCallback, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

import { comments } from '../data/comments.js'
import { useCanvasTexture, write } from './CanvasScreen.jsx'
import Plinth from './Plinth.jsx'
import { isNear, reducedMotion } from './scroll.js'

const POSITIVE = '#7fd0e6'
const NEGATIVE = '#ff7a35'
const ARM = 0.92

const brass = <meshStandardMaterial color="#c9a25e" metalness={0.75} roughness={0.32} envMapIntensity={1.8} />

function Label({ draw, width, height, scale, ...props }) {
    const map = useCanvasTexture(draw, width, height)
    return (
        <mesh {...props}>
            <planeGeometry args={[width * scale, height * scale]} />
            <meshBasicMaterial map={map} transparent toneMapped={false} />
        </mesh>
    )
}

function Pan({ side, share, color, title }) {
    const weight = useRef()
    const cords = useMemo(
        () =>
            [0, 1, 2].map((i) => {
                const a = (i / 3) * Math.PI * 2 + 0.5
                const from = new THREE.Vector3(0, 0, 0)
                const to = new THREE.Vector3(Math.cos(a) * 0.33, -0.62, Math.sin(a) * 0.33)
                const dir = to.clone().sub(from)
                return {
                    position: from.add(to).multiplyScalar(0.5),
                    quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
                    length: dir.length(),
                }
            }),
        [],
    )
    // Volume follows the probability, so the sure side visibly holds almost everything.
    const size = 0.045 + 0.19 * Math.cbrt(share)
    useFrame((_, delta) => {
        const s = weight.current
        s.scale.setScalar(THREE.MathUtils.damp(s.scale.x, size, 6, Math.min(delta, 0.1)))
        s.position.y = -0.61 + s.scale.x
    })
    const draw = useCallback(
        (ctx) => {
            write(ctx, title, 200, 60, 50, '#ffffff', 600, 'center')
            write(ctx, `${(share * 100).toFixed(1)}%`, 200, 130, 62, color, 700, 'center')
        },
        [title, share, color],
    )
    return (
        <>
            {cords.map((c, i) => (
                <mesh key={i} position={c.position} quaternion={c.quaternion}>
                    <cylinderGeometry args={[0.006, 0.006, c.length, 6]} />
                    {brass}
                </mesh>
            ))}
            <mesh position-y={-0.63}>
                <cylinderGeometry args={[0.36, 0.26, 0.05, 48]} />
                {brass}
            </mesh>
            <mesh ref={weight} scale={0.1}>
                <sphereGeometry args={[1, 40, 28]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.35} />
            </mesh>
            <Label draw={draw} width={400} height={150} scale={0.0016} position={[side * 0.05, -0.82, 0.3]} />
        </>
    )
}

export default function SentimentStation({ choice }) {
    const { positive } = comments[choice]
    const beam = useRef()
    const pans = useRef([])
    const swing = useRef({ angle: 0, speed: 0 })

    useFrame((_, delta) => {
        if (!isNear('project-15')) return
        // A damped spring: the beam overshoots and settles like a real balance.
        const goal = (positive - 0.5) * 0.5
        const s = swing.current
        const step = Math.min(delta, 0.03)
        s.speed += ((goal - s.angle) * 14 - s.speed * 2.1) * step
        s.angle = reducedMotion ? goal : s.angle + s.speed * step
        beam.current.rotation.z = s.angle
        ;[-1, 1].forEach((side, i) => {
            pans.current[i].position.set(side * ARM * Math.cos(s.angle), side * ARM * Math.sin(s.angle), 0)
        })
    })

    const drawComment = useCallback(
        (ctx) => {
            ctx.fillStyle = '#f2f6f7'
            ctx.beginPath()
            ctx.roundRect(0, 0, 1100, 190, 36)
            ctx.fill()
            ctx.beginPath()
            ctx.moveTo(510, 188)
            ctx.lineTo(550, 235)
            ctx.lineTo(590, 188)
            ctx.fill()
            write(ctx, choice, 550, 118, 66, '#0a1013', 600, 'center')
        },
        [choice],
    )

    return (
        <>
            <Plinth size={[1.5, 0.5, 0.95]} />
            <mesh position-y={0.55}>
                <cylinderGeometry args={[0.3, 0.38, 0.1, 48]} />
                {brass}
            </mesh>
            <mesh position-y={1.25}>
                <cylinderGeometry args={[0.032, 0.05, 1.4, 24]} />
                {brass}
            </mesh>
            <group position-y={1.98}>
                <mesh>
                    <sphereGeometry args={[0.075, 24, 18]} />
                    {brass}
                </mesh>
                <group ref={beam}>
                    <mesh rotation-z={Math.PI / 2}>
                        <cylinderGeometry args={[0.026, 0.026, ARM * 2, 16]} />
                        {brass}
                    </mesh>
                </group>
                {/* Positive left, negative right */}
                <group ref={(el) => (pans.current[0] = el)} position-x={-ARM}>
                    <Pan side={-1} share={positive} color={POSITIVE} title="Positive" />
                </group>
                <group ref={(el) => (pans.current[1] = el)} position-x={ARM}>
                    <Pan side={1} share={1 - positive} color={NEGATIVE} title="Negative" />
                </group>
            </group>
            <Label draw={drawComment} width={1100} height={240} scale={0.0017} position={[0, 2.44, 0.1]} />
            <mesh position={[0, 1.5, 0]} visible={false}>
                <boxGeometry args={[2.5, 2.2, 0.8]} />
            </mesh>
        </>
    )
}
