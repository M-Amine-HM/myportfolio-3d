import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import { stops } from '../data/stops.js'
import { reducedMotion, tour } from './scroll.js'

export default function CameraRig() {
    const camera = useThree((s) => s.camera)
    const size = useThree((s) => s.size)
    const current = useRef(tour.progress)
    const sway = useRef({ x: 0, y: 0 })

    const wide = size.width >= 900
    const { path, gaze } = useMemo(
        () => ({
            path: new THREE.CatmullRomCurve3(stops.map((s) => new THREE.Vector3(...s.camera))),
            gaze: new THREE.CatmullRomCurve3(
                stops.map((s) => new THREE.Vector3(...((!wide && s.narrowLook) || s.look))),
            ),
        }),
        [wide],
    )

    // Slide the picture away from the text: right of it on wide screens, above it on phones.
    useEffect(() => {
        const { width: w, height: h } = size
        camera.fov = wide ? 42 : 64
        camera.setViewOffset(w, h, wide ? -w * 0.17 : 0, wide ? 0 : h * 0.245, w, h)
        camera.updateProjectionMatrix()
        return () => camera.clearViewOffset()
    }, [camera, size, wide])

    const position = useMemo(() => new THREE.Vector3(), [])
    const target = useMemo(() => new THREE.Vector3(), [])

    useFrame(({ pointer }, delta) => {
        const goal = tour.progress
        current.current = reducedMotion
            ? Math.round(goal)
            : THREE.MathUtils.damp(current.current, goal, 5, Math.min(delta, 0.1))
        const t = THREE.MathUtils.clamp(current.current / (stops.length - 1), 0, 1)
        path.getPoint(t, position)
        gaze.getPoint(t, target)

        if (!reducedMotion) {
            sway.current.x = THREE.MathUtils.damp(sway.current.x, pointer.x * 0.22, 3, delta)
            sway.current.y = THREE.MathUtils.damp(sway.current.y, pointer.y * 0.1, 3, delta)
        }
        camera.position.set(position.x + sway.current.x, position.y + sway.current.y, position.z)
        camera.lookAt(target)
    })
    return null
}
