import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A chest built from code: ribs, spine, lungs and airways, all in one local space
// (x: left/right, y: up, z: towards the front), so one shader can light every part.

const v = (x, y, z) => new THREE.Vector3(x, y, z)
const mix = THREE.MathUtils.lerp
const step = THREE.MathUtils.smoothstep

// Tubes, cylinders and spheres all carry these; drop uv so they merge cleanly.
const tidy = (g) => {
    const out = g.index ? g.toNonIndexed() : g
    out.deleteAttribute('uv')
    return out
}

const tube = (points, radius, segments = 40) =>
    tidy(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 7))

function rod(a, b, r0, r1) {
    const dir = b.clone().sub(a)
    const g = new THREE.CylinderGeometry(r1, r0, dir.length(), 5, 1, true)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), dir.clone().normalize()))
    g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray())
    return tidy(g)
}

const spineZ = (y) => -0.4 + 0.05 * Math.cos(y * 2.2)

export function buildBones() {
    const parts = []

    for (let i = 0; i < 12; i++) {
        const width = 0.36 + 0.27 * step(i, -1, 6) - 0.03 * step(i, 8, 12)
        const depth = 0.24 + 0.16 * step(i, -1, 6)
        const top = 0.7 - i * 0.112
        const drop = 0.1 + 0.2 * step(i, 0, 8)
        // True ribs reach the sternum, false ribs curve up to it, the last two float.
        const end = i < 7 ? 0.93 : i < 10 ? 0.8 - (i - 7) * 0.05 : 0.5 - (i - 10) * 0.08
        for (const side of [-1, 1]) {
            const points = []
            for (let k = 0; k <= 16; k++) {
                const t = (k / 16) * end
                const a = t * Math.PI
                const lift = i > 2 ? 0.05 * (i - 2) * step(t, 0.72, 0.95) : 0
                points.push(
                    v(
                        side * (0.05 + width * Math.pow(Math.sin(a), 0.8) - 0.01 * t),
                        top - (drop * (1 - Math.cos(a))) / 2 + lift * 0.55,
                        mix(-0.36, 0.0, step(t, 0, 0.5)) + depth * step(t, 0.45, 0.95),
                    ),
                )
            }
            parts.push(tube(points, 0.0115))
        }
    }

    for (let i = 0; i < 16; i++) {
        const y = 0.86 - i * 0.105
        const body = new THREE.CylinderGeometry(0.055, 0.06, 0.078, 14)
        body.translate(0, y, spineZ(y))
        parts.push(tidy(body))
        for (const side of [-1, 1]) {
            parts.push(rod(v(side * 0.04, y, spineZ(y) - 0.03), v(side * 0.12, y + 0.01, spineZ(y) - 0.07), 0.016, 0.01))
        }
        parts.push(rod(v(0, y, spineZ(y) - 0.04), v(0, y - 0.05, spineZ(y) - 0.13), 0.014, 0.008))
    }

    const sternum = new THREE.SphereGeometry(1, 14, 20)
    sternum.scale(0.05, 0.31, 0.018)
    sternum.rotateX(-0.12)
    sternum.translate(0, 0.27, 0.33)
    parts.push(tidy(sternum))

    for (const side of [-1, 1]) {
        parts.push(
            tube(
                [v(side * 0.04, 0.6, 0.28), v(side * 0.2, 0.67, 0.27), v(side * 0.42, 0.74, 0.08), v(side * 0.6, 0.76, -0.04)],
                0.016,
            ),
        )
    }

    return mergeGeometries(parts)
}

const LUNG = { x: 0.29, y: 0.1, z: -0.02 }

// Half-extents of a lung at height u (-1 base, +1 apex).
const lungProfile = (u) => ({
    w: 0.265 * mix(1, 0.55, step(u, -0.3, 1)),
    d: 0.29 * mix(1, 0.6, step(u, -0.3, 1)),
})

export function buildLungs() {
    return mergeGeometries(
        [-1, 1].map((side) => {
            const g = new THREE.SphereGeometry(1, 48, 48)
            const p = g.attributes.position
            for (let i = 0; i < p.count; i++) {
                let x = p.getX(i)
                const u = p.getY(i)
                const z = p.getZ(i)
                const { w, d } = lungProfile(u)
                // Fuller than an ellipsoid towards the base, flat on the side facing the heart.
                const full = 1 + 0.3 * (1 - step(u, -0.95, 0.4)) * step(u, -1, -0.75)
                if (x * side < 0) x *= 0.62
                let px = x * w * full
                // The heart leaves a notch in the left lung (viewer's right).
                if (side > 0 && x < 0) px *= 1 - 0.75 * Math.exp(-Math.pow((u + 0.45) / 0.32, 2))
                const py = u * 0.58 + (u < 0 ? 0.09 * (1 - x * x - z * z * 0.6) * step(-u, 0.55, 1) : 0)
                p.setXYZ(i, side * LUNG.x + px, LUNG.y + py, LUNG.z + z * d * full)
            }
            g.computeVertexNormals()
            return tidy(g)
        }),
    )
}

const insideLung = (p, side) => {
    const u = (p.y - LUNG.y) / 0.56
    if (Math.abs(u) > 0.95) return false
    const { w, d } = lungProfile(u)
    const r = Math.sqrt(1 - u * u) * 0.95
    const x = (p.x - side * LUNG.x) / (w * r)
    const z = (p.z - LUNG.z) / (d * r)
    return x * x + z * z < (x * side < 0 ? 0.55 : 1)
}

export function buildAirways() {
    // Fixed seed, so the tree is the same on every visit.
    let seed = 7
    const random = () => {
        seed = (seed * 16807) % 2147483647
        return seed / 2147483647 - 0.5
    }
    const fork = v(0, 0.34, -0.1)
    const parts = [rod(v(0, 0.92, -0.06), fork, 0.036, 0.032)]

    const grow = (from, dir, length, radius, depth, side) => {
        if (depth === 0) return
        const to = from.clone().addScaledVector(dir, length)
        if (depth < 8 && !insideLung(to, side)) {
            if (length > 0.035) grow(from, dir, length * 0.6, radius, depth - 1, side)
            return
        }
        parts.push(rod(from, to, radius, radius * 0.75))
        const across = v(random(), random(), random()).cross(dir).normalize()
        for (const turn of [-1, 1]) {
            const next = dir.clone().applyAxisAngle(across, turn * (0.5 + random() * 0.35))
            grow(to, next, length * (0.8 + random() * 0.16), radius * 0.72, depth - 1, side)
        }
    }
    for (const side of [-1, 1]) {
        const root = v(side * 0.17, 0.2, -0.06)
        parts.push(rod(fork, root, 0.028, 0.022))
        grow(root, v(side * 0.55, 0.62, 0.1).normalize(), 0.13, 0.015, 8, side)
        grow(root, v(side * 0.55, -0.75, 0.15).normalize(), 0.16, 0.017, 8, side)
        grow(root, v(side * 0.9, -0.1, -0.2).normalize(), 0.13, 0.013, 8, side)
    }
    return mergeGeometries(parts)
}
