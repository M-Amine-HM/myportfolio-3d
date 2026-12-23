import { useCallback, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

import reviewQueue from '../assets/projects/banking_review_queue.webp'
import { steps } from '../data/review.js'
import CanvasScreen, { useCanvasTexture, write } from './CanvasScreen.jsx'
import Lettering from './Lettering.jsx'
import Plinth from './Plinth.jsx'
import { isNear, reducedMotion } from './scroll.js'
import Screen from './Screen.jsx'

const START = -1.3
const GATES = [-0.85, -0.3, 0.25, 0.85]
const HOLD = 0.6
const END = 1.42
const IDLE = '#53666d'
const DONE = '#7fd0e6'
const STOP = '#ff7a35'

function CardFace() {
    const draw = useCallback((ctx) => {
        write(ctx, 'Bank X', 46, 92, 64, '#ffffff', 700)
        ctx.fillStyle = '#e2c17c'
        ctx.beginPath()
        ctx.roundRect(46, 150, 92, 70, 12)
        ctx.fill()
        write(ctx, '••••  ••••  ••••  0634', 46, 320, 48, '#ffffff', 600)
    }, [])
    const map = useCanvasTexture(draw, 640, 400)
    return (
        <mesh position-z={0.0085}>
            <planeGeometry args={[0.46, 0.2875]} />
            <meshBasicMaterial map={map} transparent toneMapped={false} />
        </mesh>
    )
}

function Track({ decision, onReach }) {
    const card = useRef()
    const cardMaterial = useRef()
    const barrier = useRef()
    const lamps = useRef([])
    const place = useRef(START)
    const reached = useRef(0)
    const lastDecision = useRef(decision)

    useFrame(({ clock }, delta) => {
        if (!isNear('project-18')) return
        const step = Math.min(delta, 0.1)
        // Going back to "Waiting" replays the run from the first gate.
        if (decision === 'Waiting' && lastDecision.current !== 'Waiting') place.current = START
        lastDecision.current = decision

        const lift = barrier.current.rotation
        lift.z = THREE.MathUtils.damp(lift.z, decision === 'Approve' ? 1.45 : 0, 5, step)
        const goal = decision === 'Approve' ? (lift.z > 0.9 ? END : HOLD) : decision === 'Reject' ? START : HOLD
        const pace = 0.42 * step
        place.current = reducedMotion ? goal : place.current + THREE.MathUtils.clamp(goal - place.current, -pace * 2, pace)

        const x = place.current
        card.current.position.set(x, 0.33 + (reducedMotion ? 0 : Math.sin(clock.elapsedTime * 2) * 0.012), 0)
        const blocked = decision === 'Approve' && x > GATES[3] + 0.1
        cardMaterial.current.color.lerp(blocked ? BLOCKED : ACTIVE, Math.min(step * 5, 1))

        const passed = decision === 'Reject' ? 4 : GATES.filter((g, i) => x > (i === 3 ? g : g - 0.05)).length
        lamps.current.forEach((m, i) => {
            const human = i === 3
            m.color.set(human && decision === 'Reject' ? STOP : i < passed ? DONE : human && x >= HOLD - 0.01 ? STOP : IDLE)
        })
        if (passed !== reached.current) {
            reached.current = passed
            onReach(passed)
        }
    })

    return (
        <>
            {[-0.1, 0.1].map((z) => (
                <mesh key={z} position={[0.05, 0.02, z]}>
                    <boxGeometry args={[2.95, 0.03, 0.025]} />
                    <meshStandardMaterial color="#9fb0b6" metalness={0.8} roughness={0.3} />
                </mesh>
            ))}
            {GATES.map((x, i) => (
                <group key={x} position-x={x}>
                    {/* Square arch the card passes through */}
                    {[-0.33, 0.33].map((z) => (
                        <mesh key={z} position={[0, 0.34, z]}>
                            <boxGeometry args={[0.06, 0.68, 0.05]} />
                            <meshStandardMaterial color="#6d8189" metalness={0.5} roughness={0.4} />
                        </mesh>
                    ))}
                    <mesh position-y={0.7}>
                        <boxGeometry args={[0.06, 0.05, 0.71]} />
                        <meshBasicMaterial ref={(m) => (lamps.current[i] = m)} color={IDLE} toneMapped={false} />
                    </mesh>
                    <group position-y={0.84} rotation-y={-0.5}>
                        <Lettering text={steps[i].gate} height={0.17} color="#ecf2f3" />
                    </group>
                </group>
            ))}
            {/* Barrier at the human gate */}
            <group position={[GATES[3] - 0.04, 0.2, -0.3]} rotation-y={-Math.PI / 2}>
                <group ref={barrier}>
                    <mesh position-x={0.25}>
                        <boxGeometry args={[0.52, 0.045, 0.03]} />
                        <meshBasicMaterial color={STOP} toneMapped={false} />
                    </mesh>
                </group>
            </group>
            <group ref={card} rotation-y={-0.5} scale={1.15}>
                <RoundedBox args={[0.46, 0.29, 0.014]} radius={0.006}>
                    <meshStandardMaterial ref={cardMaterial} color="#2f7fa6" metalness={0.3} roughness={0.35} />
                </RoundedBox>
                <CardFace />
            </group>
        </>
    )
}
const ACTIVE = new THREE.Color('#2f7fa6')
const BLOCKED = new THREE.Color('#59646a')

export default function BankingStation({ choice: decision }) {
    const [passed, setPassed] = useState(0)
    const draw = useCallback(
        (ctx) => {
            ctx.fillStyle = '#0d1a1e'
            ctx.fillRect(0, 0, 1000, 800)
            write(ctx, 'Customer', 60, 95, 42, '#c3d3d8')
            write(ctx, '“I lost my card”', 60, 175, 70, '#ffffff', 700)
            steps.forEach(({ text, detail }, i) => {
                const y = 300 + i * 125
                const human = i === 3
                const on = i < passed || (human && passed >= 3)
                const color = human ? (decision === 'Approve' ? DONE : STOP) : DONE
                ctx.fillStyle = on ? color : IDLE
                ctx.beginPath()
                ctx.arc(80, y - 16, 20, 0, Math.PI * 2)
                ctx.fill()
                const outcome = { Waiting: 'Waiting for you', Approve: 'Approved: card blocked', Reject: 'Rejected: nothing blocked' }[decision]
                write(ctx, human && on ? outcome : text, 130, y, 50, on ? '#ffffff' : '#83969d', 600)
                write(ctx, detail, 940, y, 42, on ? '#c3d3d8' : '#83969d', 500, 'right')
            })
        },
        [passed, decision],
    )
    return (
        <>
            <Plinth size={[2.5, 0.64, 1.15]} />
            <group position={[0, 0.68, 0.1]} rotation-y={0.5} scale={1.08}>
                <mesh position={[0.05, -0.01, 0]}>
                    <boxGeometry args={[3.05, 0.03, 0.8]} />
                    <meshStandardMaterial color="#1b2529" metalness={0.5} roughness={0.45} />
                </mesh>
                <Track decision={decision} onReach={setPassed} />
            </group>
            <CanvasScreen draw={draw} size={[1000, 800]} height={1.15} position={[-1.2, 2.4, -1.2]} rotation-y={0.2} brightness={0.9} />
            <Screen image={reviewQueue} aspect={1400 / 840} height={1.05} position={[1.2, 2.4, -1.2]} rotation-y={-0.2} brightness={0.7} />
        </>
    )
}
