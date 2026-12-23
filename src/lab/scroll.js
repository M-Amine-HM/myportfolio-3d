import { stops } from '../data/stops.js'

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Position along the tour: 0 is the first stop, 1 the second, 1.5 halfway to the third.
// Shared with the render loop, so it is a plain object rather than React state.
export const tour = { progress: 0 }

// Hold the camera still around each stop so the text can be read, and travel in between.
const ease = (t) => {
    const x = Math.min(Math.max((t - 0.22) / 0.56, 0), 1)
    return x * x * (3 - 2 * x)
}

export function readProgress() {
    const middle = window.scrollY + window.innerHeight / 2
    const centres = stops.map(({ id }) => {
        const el = document.getElementById(id)
        return el.offsetTop + el.offsetHeight / 2
    })
    let i = 0
    while (i < centres.length - 1 && middle > centres[i + 1]) i++
    if (i === centres.length - 1) return i
    return i + ease((middle - centres[i]) / (centres[i + 1] - centres[i]))
}

export function goTo(id) {
    const el = document.getElementById(id)
    el?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: el.offsetHeight > window.innerHeight ? 'start' : 'center',
    })
}

// Stations only animate while the visitor is at or next to them.
export const isNear = (id) => Math.abs(tour.progress - stops.findIndex((s) => s.id === id)) < 1.4
