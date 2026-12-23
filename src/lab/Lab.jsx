import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'

import { archive, bays, END_Z, stations } from '../data/stops.js'
import ArchiveStation from './ArchiveStation.jsx'
import BankingStation from './BankingStation.jsx'
import CameraRig from './CameraRig.jsx'
import FootballStation from './FootballStation.jsx'
import Hall from './Hall.jsx'
import MedVisionStation from './MedVisionStation.jsx'
import MotorStation from './MotorStation.jsx'
import MuseumStation from './MuseumStation.jsx'
import SentimentStation from './SentimentStation.jsx'

// The exhibit of each featured project, by project id
const exhibits = {
    2: MedVisionStation,
    14: MotorStation,
    15: SentimentStation,
    16: FootballStation,
    17: MuseumStation,
    18: BankingStation,
}
const small = window.matchMedia('(max-width: 899px), (pointer: coarse)').matches

// Page controls float above the canvas; their clicks are not for the exhibits.
const onControl = (e) => e.nativeEvent.target.closest('a, button, label, summary, dialog')

function Bay({ bay, onClick, children }) {
    return (
        <group
            position={bay.position}
            rotation-y={bay.rotation}
            onClick={onClick}
            onPointerOver={() => (document.body.style.cursor = 'pointer')}
            onPointerOut={() => (document.body.style.cursor = '')}
        >
            <Suspense fallback={null}>{children}</Suspense>
        </group>
    )
}

export default function Lab({ choices, onSelect }) {
    const [quality, setQuality] = useState(small ? 'low' : 'high')
    const high = quality === 'high'
    const select = (e, id, project) => {
        e.stopPropagation()
        if (!onControl(e)) onSelect(id, project)
    }

    return (
        <Canvas
            dpr={high ? [1, 1.75] : [1, 1.25]}
            camera={{ fov: 42, near: 0.1, far: 60 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
            // The page scrolls above the canvas, so listen for the pointer on the whole page.
            eventSource={document.getElementById('root')}
            eventPrefix="client"
        >
            <color attach="background" args={['#0a1013']} />
            <fog attach="fog" args={['#0a1013', 12, 42]} />

            <PerformanceMonitor onDecline={() => setQuality('low')} />

            <hemisphereLight args={['#cfe4ea', '#2c3a40', 1.5]} />
            {bays.map(({ id, position, side }) => (
                <pointLight key={id} position={[side * 2.6, 3.9, position[2] + 1.6]} color="#e8f2f4" intensity={34} distance={11} decay={2} />
            ))}
            <pointLight position={[0, 4, END_Z + 3.5]} color="#e8f2f4" intensity={40} distance={12} decay={2} />
            <Environment resolution={64} frames={1}>
                <Lightformer intensity={2} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[8, 1.2, 1]} />
                <Lightformer intensity={0.8} position={[-5, 1, 2]} rotation-y={Math.PI / 2} scale={[8, 0.4, 1]} color="#a9d3e0" />
                <Lightformer intensity={0.8} position={[5, 1, -2]} rotation-y={-Math.PI / 2} scale={[8, 0.4, 1]} color="#a9d3e0" />
            </Environment>

            <CameraRig />
            <Hall reflections={high} />
            {stations.map((station) => {
                const { id, project } = station
                const Exhibit = exhibits[project.id]
                return (
                    <Bay key={id} bay={station} onClick={(e) => select(e, id, project)}>
                        <Exhibit choice={choices[project.id]} />
                    </Bay>
                )
            })}
            <Bay bay={archive}>
                <ArchiveStation onOpen={(e, project) => select(e, archive.id, project)} />
            </Bay>
        </Canvas>
    )
}
