import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

import cover from '../assets/projects/football_analysis.webp'
import match from '../data/match.json'
import CanvasScreen, { write } from './CanvasScreen.jsx'
import { createPitchMaterial, MAX_PLAYERS } from './pitchMaterial.js'
import Plinth from './Plinth.jsx'
import { isNear, reducedMotion } from './scroll.js'
import Screen from './Screen.jsx'

const SCALE = 2.75 / 105
const toX = (x) => (x - 52.5) * SCALE
const toZ = (y) => (y - 34) * SCALE
const COLORS = { A: '#5fb4ff', B: '#ff8a3d', REF: '#d9e3e6', ball: '#ffffff' }

// Position of a track at a moment (in samples), or null while it is not on camera.
function locate(track, time, out) {
    const at = time - track.start
    const i = Math.floor(at)
    if (at < 0 || i * 2 >= track.xy.length || track.xy[i * 2] === -1) return null
    const j = i * 2 + 2 < track.xy.length && track.xy[i * 2 + 2] !== -1 ? i + 1 : i
    const f = at - i
    return out.set(
        THREE.MathUtils.lerp(track.xy[i * 2], track.xy[j * 2], f) / 10,
        THREE.MathUtils.lerp(track.xy[i * 2 + 1], track.xy[j * 2 + 1], f) / 10,
    )
}

function buildHeatmap() {
    const [w, h] = [105, 68]
    const grid = new Float32Array(w * h)
    for (const { team, xy } of match.tracks) {
        if (team !== 'A' && team !== 'B') continue
        for (let i = 0; i < xy.length; i += 2) {
            if (xy[i] === -1) continue
            const [px, py] = [xy[i] / 10, xy[i + 1] / 10]
            for (let y = Math.max(0, Math.floor(py - 6)); y < Math.min(h, py + 6); y++) {
                for (let x = Math.max(0, Math.floor(px - 6)); x < Math.min(w, px + 6); x++) {
                    grid[y * w + x] += Math.exp(-((x - px) ** 2 + (y - py) ** 2) / 8)
                }
            }
        }
    }
    const max = grid.reduce((a, b) => Math.max(a, b), 0)
    const t = new THREE.DataTexture(Uint8Array.from(grid, (v) => (v / max) * 255), w, h, THREE.RedFormat)
    t.magFilter = t.minFilter = THREE.LinearFilter
    t.unpackAlignment = 1
    t.needsUpdate = true
    return t
}

// Shirt numbers are not detected, so each figure carries its tracking ID, as in the project.
function useTags() {
    const tags = useMemo(
        () =>
            match.tracks.map(({ id, team }) => {
                if (team === 'ball') return null
                const canvas = document.createElement('canvas')
                canvas.width = 96
                canvas.height = 56
                const ctx = canvas.getContext('2d')
                ctx.fillStyle = COLORS[team]
                ctx.beginPath()
                ctx.roundRect(0, 0, 96, 56, 12)
                ctx.fill()
                ctx.font = '700 42px sans-serif'
                ctx.textAlign = 'center'
                ctx.fillStyle = '#0a1013'
                ctx.fillText(team === 'REF' ? 'Ref' : id, 48, 43)
                const map = new THREE.CanvasTexture(canvas)
                map.colorSpace = THREE.SRGBColorSpace
                return map
            }),
        [],
    )
    useEffect(() => () => tags.forEach((t) => t?.dispose()), [tags])
    return tags
}

function Replay({ view, onEvent }) {
    const figures = useRef([])
    const pass = useRef()
    const time = useRef(reducedMotion ? 90 : 0)
    const lastEvent = useRef(-1)
    const tags = useTags()
    const heatmap = useMemo(buildHeatmap, [])
    const pitch = useMemo(() => createPitchMaterial(heatmap), [heatmap])
    const pose = useMemo(() => ({ here: new THREE.Vector2(), from: new THREE.Vector2(), to: new THREE.Vector2() }), [])
    useEffect(
        () => () => {
            pitch.dispose()
            heatmap.dispose()
        },
        [pitch, heatmap],
    )

    useFrame((_, delta) => {
        if (!isNear('project-16')) return
        const step = Math.min(delta, 0.1)
        if (!reducedMotion) time.current = (time.current + step * match.fps) % (match.frames - 1)
        const u = pitch.uniforms
        u.uControl.value = THREE.MathUtils.damp(u.uControl.value, view === 'Pitch control' ? 1 : 0, 5, step)
        u.uHeat.value = THREE.MathUtils.damp(u.uHeat.value, view === 'Heatmap' ? 1 : 0, 5, step)

        let count = 0
        match.tracks.forEach((track, i) => {
            const figure = figures.current[i]
            const p = locate(track, time.current, pose.here)
            figure.visible = Boolean(p)
            if (!p) return
            figure.position.set(toX(p.x), 0, toZ(p.y))
            if ((track.team === 'A' || track.team === 'B') && count < MAX_PLAYERS) {
                u.uPlayers.value[count++].set(p.x, p.y, track.team === 'A' ? 0 : 1)
            }
        })
        u.uCount.value = count

        // Join passer and receiver for a moment after each detected pass or turnover.
        const seconds = time.current / match.fps
        const index = match.events.findLastIndex((e) => e.t <= seconds)
        if (index !== lastEvent.current) {
            lastEvent.current = index
            onEvent(index)
        }
        const event = match.events[index]
        const find = (id) => match.tracks.find((t) => t.id === id)
        const a = event && seconds - event.t < 1.6 && locate(find(event.from), time.current, pose.from)
        const b = a && locate(find(event.to), time.current, pose.to)
        pass.current.visible = Boolean(b)
        if (b) {
            const [x0, z0, x1, z1] = [toX(a.x), toZ(a.y), toX(b.x), toZ(b.y)]
            pass.current.position.set((x0 + x1) / 2, 0.012, (z0 + z1) / 2)
            pass.current.rotation.y = -Math.atan2(z1 - z0, x1 - x0)
            pass.current.scale.x = Math.hypot(x1 - x0, z1 - z0)
        }
    })

    return (
        <>
            <mesh rotation-x={-Math.PI / 2} material={pitch}>
                <planeGeometry args={[109 * SCALE, 72 * SCALE]} />
            </mesh>
            {match.tracks.map(({ id, team }, i) => (
                <group key={id} ref={(el) => (figures.current[i] = el)} visible={false}>
                    {team === 'ball' ? (
                        <mesh position-y={0.025}>
                            <sphereGeometry args={[0.02, 16, 12]} />
                            <meshBasicMaterial color={COLORS.ball} toneMapped={false} />
                        </mesh>
                    ) : (
                        <>
                            <mesh position-y={0.08}>
                                <capsuleGeometry args={[0.026, 0.085, 4, 12]} />
                                <meshStandardMaterial color={COLORS[team]} emissive={COLORS[team]} emissiveIntensity={0.25} roughness={0.5} />
                            </mesh>
                            <mesh position-y={0.006} rotation-x={-Math.PI / 2}>
                                <ringGeometry args={[0.032, 0.041, 24]} />
                                <meshBasicMaterial color={COLORS[team]} toneMapped={false} />
                            </mesh>
                            <sprite position-y={0.21} scale={[0.108, 0.063, 1]}>
                                <spriteMaterial map={tags[i]} toneMapped={false} />
                            </sprite>
                        </>
                    )}
                </group>
            ))}
            <mesh ref={pass} visible={false}>
                <boxGeometry args={[1, 0.006, 0.014]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
        </>
    )
}

function split(ctx, y, title, a, b) {
    write(ctx, title, 60, y, 46, '#ffffff', 600)
    const full = 880
    ctx.fillStyle = COLORS.A
    ctx.fillRect(60, y + 30, (full * a) / 100, 60)
    ctx.fillStyle = COLORS.B
    ctx.fillRect(60 + (full * a) / 100, y + 30, (full * b) / 100, 60)
    write(ctx, `${a}%`, 78, y + 76, 44, '#0a1013', 700)
    write(ctx, `${b}%`, 922, y + 76, 44, '#0a1013', 700, 'right')
}

export default function FootballStation({ choice: view }) {
    const [event, setEvent] = useState(-1)
    const draw = useCallback(
        (ctx) => {
            ctx.fillStyle = '#0d1a1e'
            ctx.fillRect(0, 0, 1000, 800)
            write(ctx, 'Team A', 60, 100, 50, COLORS.A, 700)
            write(ctx, 'Team B', 940, 100, 50, COLORS.B, 700, 'right')
            // Totals from the project's summary of this clip
            split(ctx, 210, 'Possession', 24, 76)
            split(ctx, 390, 'Pitch control', 58, 42)
            const e = match.events[event]
            write(ctx, 'Last event', 60, 600, 46, '#c3d3d8')
            const text = e ? `${e.type === 'pass' ? 'Pass' : 'Turnover'}: player ${e.from} to ${e.to}` : 'Kick-off of the clip'
            write(ctx, text, 60, 690, 68, e ? COLORS[e.team] : '#ffffff', 700)
        },
        [event],
    )
    return (
        <>
            <Plinth size={[2.3, 0.62, 0.9]} />
            <mesh position={[0, 0.8, -0.08]}>
                <boxGeometry args={[1.5, 0.5, 0.3]} />
                <meshStandardMaterial color="#2a363b" metalness={0.4} roughness={0.5} />
            </mesh>
            <group position={[0, 1.18, 0.1]} rotation-x={0.52}>
                <mesh position-y={-0.045}>
                    <boxGeometry args={[109 * SCALE + 0.08, 0.08, 72 * SCALE + 0.08]} />
                    <meshStandardMaterial color="#1b2529" metalness={0.5} roughness={0.45} />
                </mesh>
                <Replay view={view} onEvent={setEvent} />
            </group>
            <CanvasScreen draw={draw} size={[1000, 800]} height={1.05} position={[-1.2, 2.4, -1.2]} rotation-y={0.2} brightness={0.9} />
            <Screen image={cover} aspect={16 / 9} height={1.05} position={[1.1, 2.4, -1.2]} rotation-y={-0.2} brightness={0.8} />
        </>
    )
}
