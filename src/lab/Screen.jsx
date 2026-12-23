import { useTexture } from '@react-three/drei'
import * as THREE from 'three'

// A monitor on a floor stand. `position` is the centre of the picture.
export function Monitor({ map, aspect, height, position, brightness = 0.62, ...props }) {
    const width = height * aspect
    const legHeight = position[1] - height / 2
    return (
        <group position={position} {...props}>
            <mesh position-z={-0.035}>
                <boxGeometry args={[width + 0.07, height + 0.07, 0.06]} />
                <meshStandardMaterial color="#10171a" metalness={0.6} roughness={0.45} />
            </mesh>
            <mesh>
                <planeGeometry args={[width, height]} />
                <meshBasicMaterial map={map} color={new THREE.Color().setScalar(brightness)} toneMapped={false} />
            </mesh>
            <mesh position={[0, -height / 2 - legHeight / 2, -0.05]}>
                <boxGeometry args={[0.07, legHeight, 0.05]} />
                <meshStandardMaterial color="#2a363b" metalness={0.8} roughness={0.35} />
            </mesh>
            <mesh position={[0, -position[1] + 0.02, -0.05]}>
                <boxGeometry args={[Math.min(width * 0.55, 1), 0.04, 0.42]} />
                <meshStandardMaterial color="#1b2529" metalness={0.75} roughness={0.4} />
            </mesh>
        </group>
    )
}

export default function Screen({ image, ...props }) {
    const map = useTexture(image, (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
    })
    return <Monitor map={map} {...props} />
}
