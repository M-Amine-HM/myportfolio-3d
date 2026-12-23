import { useEffect, useState } from 'react'
import * as THREE from 'three'

// Lettering painted on the walls, drawn with the page font.
function useLettering(text, color) {
    const [texture, setTexture] = useState(null)
    useEffect(() => {
        let made
        let cancelled = false
        const font = '700 150px "Archivo Variable", sans-serif'
        document.fonts.load(font, text).finally(() => {
            if (cancelled) return
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')
            ctx.font = font
            canvas.width = Math.ceil(ctx.measureText(text).width) + 20
            canvas.height = 200
            ctx.font = font
            ctx.fillStyle = color
            ctx.textBaseline = 'middle'
            ctx.fillText(text, 10, 104)
            made = new THREE.CanvasTexture(canvas)
            made.colorSpace = THREE.SRGBColorSpace
            made.anisotropy = 8
            setTexture(made)
        })
        return () => {
            cancelled = true
            made?.dispose()
        }
    }, [text, color])
    return texture
}

export default function Lettering({ text, height, color = '#c3d3d8', ...props }) {
    const map = useLettering(text, color)
    if (!map) return null
    return (
        <mesh {...props}>
            <planeGeometry args={[(height * map.image.width) / map.image.height, height]} />
            <meshBasicMaterial map={map} transparent depthWrite={false} />
        </mesh>
    )
}
