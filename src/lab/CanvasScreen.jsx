import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

import { Monitor } from './Screen.jsx'

const FONT = '"Archivo Variable", sans-serif'

export function write(ctx, value, x, y, size, color, weight = 500, align = 'left') {
    ctx.font = `${weight} ${size}px ${FONT}`
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(value, x, y)
}

// A texture painted by `draw(ctx)`; repainted when `draw` changes. Memoise `draw`.
export function useCanvasTexture(draw, width, height) {
    const texture = useMemo(() => {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const t = new THREE.CanvasTexture(canvas)
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 8
        return t
    }, [width, height])
    useEffect(() => () => texture.dispose(), [texture])

    useEffect(() => {
        let cancelled = false
        const paint = () => {
            if (cancelled) return
            const ctx = texture.image.getContext('2d')
            ctx.clearRect(0, 0, width, height)
            draw(ctx)
            texture.needsUpdate = true
        }
        // Paint at once, then again if the page font was still loading.
        paint()
        document.fonts.load(`700 40px ${FONT}`).then(paint, () => {})
        return () => {
            cancelled = true
        }
    }, [draw, texture, width, height])
    return texture
}

export default function CanvasScreen({ draw, size: [width, height], ...props }) {
    const map = useCanvasTexture(draw, width, height)
    return <Monitor map={map} aspect={width / height} {...props} />
}
