import { projects } from './projects.js'

// The lab is one straight hall running along -z. Each featured project gets a
// station, alternating right / left, and the page scrolls the camera between them.
export const SPACING = 11
export const HALL_HALF_WIDTH = 6
export const HALL_HEIGHT = 5.2

const featured = projects.filter((p) => p.featured).sort((a, b) => a.featured - b.featured)
export const otherProjects = projects.filter((p) => !p.featured)

const bay = (i, rest) => {
    const side = i % 2 === 0 ? 1 : -1
    const z = -i * SPACING
    const position = [side * 3.5, 0, z]
    const camera = [side * -1.3, 1.65, z + 4.6]
    return {
        ...rest,
        side,
        position,
        // Turn the station towards the camera that will be looking at it.
        rotation: Math.atan2(camera[0] - position[0], camera[2] - position[2]),
        camera,
        look: [side * 3.4, 1.5, z],
    }
}

export const stations = featured.map((project, i) =>
    bay(i, { id: `project-${project.id}`, label: project.name, project }),
)
export const archive = bay(stations.length, { id: 'more-projects', label: 'More projects' })
export const bays = [...stations, archive]

export const END_Z = -(bays.length - 1) * SPACING - 13

export const stops = [
    { id: 'entrance', label: 'Entrance', camera: [-1.6, 1.9, 10.5], look: [1.2, 1.55, 0], narrowLook: [2.7, 1.5, 0] },
    ...bays,
    { id: 'contact', label: 'Contact', camera: [0, 1.7, END_Z + 7], look: [0, 1.7, END_Z] },
]

// Regions each class usually affects, in chest space: [x, y, z, radius].
// Illustrative only: the real model outputs are in the project screenshots.
export const findings = {
    Normal: [],
    Pneumonia: [[-0.3, -0.24, 0.06, 0.23]],
    'COVID-19': [
        [-0.42, -0.14, 0, 0.19],
        [0.42, -0.2, 0, 0.2],
        [0.38, 0.1, -0.06, 0.14],
    ],
    Tuberculosis: [
        [-0.24, 0.36, 0, 0.16],
        [0.22, 0.4, 0.02, 0.11],
    ],
}
