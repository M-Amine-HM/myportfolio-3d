import { useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'

import { profile } from '../data/profile.js'
import { END_Z, HALL_HALF_WIDTH as W, HALL_HEIGHT as H, bays } from '../data/stops.js'
import Lettering from './Lettering.jsx'

const START_Z = 16
const LENGTH = START_Z - END_Z
const MID_Z = (START_Z + END_Z) / 2
const BAY = 2.75

// Upright fins along both walls and light bars across the ceiling: one draw call each.
function Repeated({ transforms, children }) {
    const ref = useRef()
    useLayoutEffect(() => {
        const m = new THREE.Matrix4()
        transforms.forEach((p, i) => ref.current.setMatrixAt(i, m.makeTranslation(...p)))
        ref.current.instanceMatrix.needsUpdate = true
        ref.current.computeBoundingSphere()
    }, [transforms])
    return (
        <instancedMesh ref={ref} args={[undefined, undefined, transforms.length]}>
            {children}
        </instancedMesh>
    )
}

export default function Hall({ reflections }) {
    const wide = useThree((s) => s.size.width >= 900)
    const { fins, bars } = useMemo(() => {
        const fins = []
        const bars = []
        for (let z = START_Z, i = 0; z > END_Z; z -= BAY, i++) {
            fins.push([-W + 0.12, H / 2, z], [W - 0.12, H / 2, z])
            if (i % 2 === 0) bars.push([0, H - 0.12, z - BAY / 2])
        }
        return { fins, bars }
    }, [])

    return (
        <>
            <mesh rotation-x={-Math.PI / 2} position={[0, 0, MID_Z]}>
                <planeGeometry args={[W * 2, LENGTH]} />
                {reflections ? (
                    <MeshReflectorMaterial
                        resolution={512}
                        blur={[220, 60]}
                        mixBlur={1}
                        mixStrength={7}
                        mixContrast={1}
                        mirror={0.7}
                        color="#2b383d"
                        metalness={0.3}
                        roughness={0.75}
                        depthScale={0.6}
                        minDepthThreshold={0.4}
                        maxDepthThreshold={1.4}
                    />
                ) : (
                    <meshStandardMaterial color="#27343a" metalness={0.3} roughness={0.5} />
                )}
            </mesh>

            {[-1, 1].map((side) => (
                <group key={side}>
                    <mesh position={[side * W, H / 2, MID_Z]} rotation-y={(-side * Math.PI) / 2}>
                        <planeGeometry args={[LENGTH, H]} />
                        <meshStandardMaterial color="#36474e" roughness={0.9} />
                    </mesh>
                    {/* Light line where the wall meets the floor */}
                    <mesh position={[side * (W - 0.03), 0.06, MID_Z]}>
                        <boxGeometry args={[0.03, 0.03, LENGTH]} />
                        <meshBasicMaterial color="#8fb4c0" toneMapped={false} />
                    </mesh>
                </group>
            ))}

            <Repeated transforms={fins}>
                <boxGeometry args={[0.24, H, 0.16]} />
                <meshStandardMaterial color="#2a373c" metalness={0.1} roughness={0.6} />
            </Repeated>

            <mesh rotation-x={Math.PI / 2} position={[0, H, MID_Z]}>
                <planeGeometry args={[W * 2, LENGTH]} />
                <meshStandardMaterial color="#2c3a40" roughness={1} />
            </mesh>
            <Repeated transforms={bars}>
                <boxGeometry args={[6.4, 0.05, 0.12]} />
                <meshBasicMaterial color="#dcebef" toneMapped={false} />
            </Repeated>

            {/* On phones the signs would sit behind the page header */}
            {wide && bays.map(({ id, label, side, position }) => (
                <Lettering
                    key={id}
                    text={label}
                    height={0.52}
                    position={[side * (W - 0.26), 3.85, position[2] - 1.2]}
                    rotation-y={(-side * Math.PI) / 2}
                />
            ))}

            <mesh position={[0, H / 2, END_Z]}>
                <planeGeometry args={[W * 2, H]} />
                <meshStandardMaterial color="#36474e" roughness={0.9} />
            </mesh>
            <Lettering text={profile.shortName} height={wide ? 0.72 : 0.52} color="#e6eff1" position={[0, 2.3, END_Z + 0.05]} />
            <Lettering text={profile.role} height={wide ? 0.4 : 0.32} color="#ff9a52" position={[0, 1.72, END_Z + 0.05]} />
        </>
    )
}
