import { useCallback } from 'react'

import { ALARM_AT, machines, riskText } from '../data/machines.js'
import CanvasScreen, { write } from './CanvasScreen.jsx'

const W = 1000
const H = 960
const number = (n) => Math.round(n).toLocaleString('en-US')

function draw(ctx, name) {
    const m = machines[name]
    const alarm = m.risk >= ALARM_AT
    const text = (...args) => write(ctx, ...args)

    ctx.fillStyle = alarm ? '#2a0f08' : '#0d1a1e'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = alarm ? '#ff6a2b' : '#a9d3e0'
    ctx.fillRect(0, 0, W, 14)

    text('Failure risk', 60, 110, 46, '#c3d3d8')
    text(riskText(m.risk), 60, 250, 140, '#ffffff', 700)
    text(alarm ? `Alarm: ${name.toLowerCase()}` : 'No alarm', W - 60, 110, 46, alarm ? '#ff9a52' : '#a9d3e0', 700, 'right')

    const rows = [
        ['Heat', `${m.gap.toFixed(1)} K gap`],
        ['Power', `${number(m.power)} W`],
        ['Overstrain', `${number(m.strain)} min·Nm`],
    ]
    const left = 60
    const full = W - 120
    const limit = 0.72 // where 100% of a limit sits along the bar
    rows.forEach(([label, value], i) => {
        const y = 370 + i * 150
        const past = m.load[label] > 1
        text(label, left, y, 44, '#ffffff', 600)
        text(value, W - 60, y, 44, '#c3d3d8', 500, 'right')
        ctx.fillStyle = 'rgba(255,255,255,0.12)'
        ctx.fillRect(left, y + 28, full, 26)
        ctx.fillStyle = past ? '#ff6a2b' : '#7fb2c2'
        ctx.fillRect(left, y + 28, full * Math.min(m.load[label] * limit, 1), 26)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(left + full * limit - 3, y + 18, 6, 46)
    })
    text('limit', left + full * limit, 370 + 2 * 150 + 105, 34, '#c3d3d8', 500, 'center')
    text(`${number(m.rpm)} rpm    ${m.torque} Nm    ${m.wear} min of tool wear`, 60, H - 50, 40, '#c3d3d8')
}

export default function MachineReadout({ machine, ...props }) {
    const paint = useCallback((ctx) => draw(ctx, machine), [machine])
    return <CanvasScreen draw={paint} size={[W, H]} brightness={0.9} {...props} />
}
