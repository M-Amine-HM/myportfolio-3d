import museum from './museum.json'

// English names for the museum's rooms; the plan itself comes from the museum's own code.
const about = {
    sante: ['Health', 'from CRISPR gene editing to medical nanorobots'],
    espace: ['Space', 'the reusable rocket and the first crewed Moon base'],
    planete: ['Planet', 'from the Paris Agreement to a hydroponic home garden'],
    ia: ['AI & Digital', 'from 5G to brain-computer interfaces'],
    energie: ['Energy', 'from fusion energy gain to smart cities'],
    quotidien: ['Daily Life', 'from the touchscreen phone to a home that recycles its water'],
}

export const walls = museum.walls
export const rooms = Object.fromEntries(
    museum.rooms
        .filter((room) => about[room.id])
        .map((room) => {
            const [name, text] = about[room.id]
            const years = room.frames.map((f) => f.year)
            return [name, { ...room, text, from: Math.min(...years), to: Math.max(...years) }]
        }),
)
