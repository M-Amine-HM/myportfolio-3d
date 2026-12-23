import { RoundedBox } from '@react-three/drei'

export default function Plinth({ size, position = [0, size[1] / 2, 0] }) {
    return (
        <RoundedBox args={size} radius={0.04} position={position}>
            <meshStandardMaterial color="#34444b" metalness={0.25} roughness={0.5} />
        </RoundedBox>
    )
}
