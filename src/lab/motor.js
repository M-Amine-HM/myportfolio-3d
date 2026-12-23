import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A cutaway electric motor turning a milling tool. The shaft runs along z and the
// opening in the housing faces -x; the station turns the whole thing to face the visitor.

const DEG = Math.PI / 180
const CUT_FROM = 98 * DEG
const CUT_TO = 206 * DEG

const plain = (g) => {
    const out = g.index ? g.toNonIndexed() : g
    out.deleteAttribute('uv')
    return out
}

// A ring wall along z, open where the cutaway is.
function shell(outer, inner, length, from = CUT_TO, to = CUT_FROM + 2 * Math.PI) {
    const shape = new THREE.Shape()
    shape.absarc(0, 0, outer, from, to, false)
    shape.absarc(0, 0, inner, to, from, true)
    shape.closePath()
    const g = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 64 })
    g.translate(0, 0, -length / 2)
    return plain(g)
}

const cylinder = (r0, r1, length, z, segments = 48) => {
    const g = new THREE.CylinderGeometry(r1, r0, length, segments)
    g.rotateX(Math.PI / 2)
    g.translate(0, 0, z)
    return plain(g)
}

const around = (count, make) =>
    Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2
        const g = make(angle)
        if (!g) return null
        g.rotateZ(angle)
        return plain(g)
    }).filter(Boolean)

const inCut = (angle) => angle > CUT_FROM - 0.03 && angle < CUT_TO + 0.03

export function buildHousing() {
    const fins = around(48, (angle) => {
        if (inCut(angle)) return null
        const g = new THREE.BoxGeometry(0.075, 0.013, 0.98)
        g.translate(0.485, 0, 0)
        return g
    })
    const feet = [-0.34, 0.34].flatMap((z) =>
        [-1, 1].map((side) => {
            const g = new THREE.BoxGeometry(0.2, 0.2, 0.16)
            g.translate(side * 0.3, -0.47, z)
            return plain(g)
        }),
    )
    return mergeGeometries([shell(0.45, 0.415, 1), ...fins, ...feet])
}

// Bearing plates, fan cover and bolts: the bare metal that holds it together.
export function buildFrame() {
    const bolts = [-0.555, 0.555].flatMap((z) =>
        around(8, () => {
            const g = new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6)
            g.rotateX(Math.PI / 2)
            g.translate(0.44, 0, z)
            return g
        }),
    )
    const plates = [-0.52, 0.52].map((z) => {
        const g = shell(0.49, 0.1, 0.05, 0, Math.PI * 2)
        g.translate(0, 0, z)
        return g
    })
    const hub = shell(0.15, 0.078, 0.1, 0, Math.PI * 2)
    hub.translate(0, 0, 0.58)
    const guard = [0.12, 0.22, 0.32, 0.42].map((r) => {
        const g = new THREE.TorusGeometry(r, 0.009, 8, 64)
        g.translate(0, 0, -0.84)
        return plain(g)
    })
    const spokes = around(4, () => {
        const g = new THREE.BoxGeometry(0.42, 0.014, 0.014)
        g.translate(0.21, 0, -0.84)
        return g
    })
    const cover = shell(0.45, 0.435, 0.3)
    cover.translate(0, 0, -0.69)
    return mergeGeometries([...plates, ...bolts, hub, cover, ...guard, ...spokes])
}

export const buildStator = () => shell(0.41, 0.265, 0.62)

export function buildWindings() {
    // The coils show as bundles looping round both ends of the stator.
    const loops = [-1, 1].flatMap((end) =>
        around(24, () => {
            const g = new THREE.TorusGeometry(0.058, 0.021, 8, 18)
            g.scale(1, 1, 1.5)
            g.rotateX(Math.PI / 2)
            g.rotateX(0.5 * end)
            g.translate(0.335, 0, end * 0.375)
            return g
        }),
    )
    const bands = [-1, 1].map((end) => {
        const g = new THREE.TorusGeometry(0.335, 0.032, 10, 72)
        g.translate(0, 0, end * 0.36)
        return plain(g)
    })
    // Copper bars visible on the two faces of the cut.
    const bars = [CUT_FROM, CUT_TO].flatMap((angle) =>
        [0.3, 0.345].map((r) => {
            const g = new THREE.CylinderGeometry(0.017, 0.017, 0.63, 10)
            g.rotateX(Math.PI / 2)
            g.translate(r * Math.cos(angle), r * Math.sin(angle), 0)
            return plain(g)
        }),
    )
    return mergeGeometries([...loops, ...bands, ...bars])
}

export function buildRotor() {
    // Slightly skewed bars, as in a real squirrel cage; they also make the spin visible.
    const bars = around(14, () => {
        const g = new THREE.BoxGeometry(0.022, 0.03, 0.62)
        g.rotateX(0.16)
        g.translate(0.238, 0, 0)
        return g
    })
    const rings = [-0.31, 0.31].map((z) => cylinder(0.242, 0.242, 0.035, z))
    return mergeGeometries([...bars, ...rings])
}

export function buildShaft() {
    const blades = around(7, () => {
        const g = new THREE.BoxGeometry(0.3, 0.1, 0.012)
        g.rotateX(0.75)
        g.translate(0.22, 0, -0.7)
        return g
    })
    const jaws = around(3, () => {
        const g = new THREE.BoxGeometry(0.05, 0.05, 0.08)
        g.translate(0.09, 0, 0.93)
        return g
    })
    return mergeGeometries([
        cylinder(0.225, 0.225, 0.6, 0),
        cylinder(0.07, 0.07, 1.5, 0),
        cylinder(0.09, 0.09, 0.12, -0.7),
        cylinder(0.15, 0.15, 0.16, 0.76),
        cylinder(0.15, 0.1, 0.07, 0.875),
        ...blades,
        ...jaws,
    ])
}

export function buildTool() {
    const length = 0.52
    const g = new THREE.CylinderGeometry(0.062, 0.062, length, 60, 60)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i)
        const y = p.getY(i)
        const z = p.getZ(i)
        // Four spiral flutes, cut into everything but the end held by the chuck.
        const cut = THREE.MathUtils.smoothstep(y, -length / 2 + 0.05, -length / 2 + 0.12)
        const groove = Math.pow(Math.abs(Math.sin(2 * (Math.atan2(z, x) + y * 9))), 0.6)
        const k = 1 - 0.42 * cut * (1 - groove)
        p.setXYZ(i, x * k, y, z * k)
    }
    g.computeVertexNormals()
    g.rotateX(Math.PI / 2)
    g.translate(0, 0, 1.2)
    return plain(g)
}
