import { comments } from '../data/comments.js'
import { ALARM_AT, machines, riskText } from '../data/machines.js'
import { decisions } from '../data/review.js'
import { rooms } from '../data/rooms.js'
import { findings } from '../data/stops.js'

// What the visitor can try at each station, by project id. The choice drives the 3D exhibit.
export const panels = {
    2: {
        legend: 'Show typical regions for',
        options: Object.keys(findings),
        initial: 'COVID-19',
        note: 'An illustration, not live model output.',
    },
    14: {
        legend: 'Run a machine',
        options: Object.keys(machines),
        initial: 'Healthy',
        result: (name) => {
            const { risk, reason } = machines[name]
            const alarm = risk >= ALARM_AT
            return { title: `Failure risk ${riskText(risk)}, ${alarm ? 'alarm on' : 'no alarm'}.`, alarm, text: reason }
        },
        note: 'Real test-set machines, scored by my model.',
    },
    16: {
        legend: 'Show on the pitch',
        options: ['Tracking', 'Pitch control', 'Heatmap'],
        initial: 'Tracking',
        result: (name) =>
            ({
                Tracking: { title: 'Who is where.', text: 'Each player keeps an ID while the camera moves.' },
                'Pitch control': { title: 'Who owns the space.', text: 'Each spot takes the colour of the closest player’s team.' },
                Heatmap: { title: 'Where the play happened.', text: 'Both teams’ positions, added up over the clip.' },
            })[name],
        note: '25 seconds of France–Belgium, as my pipeline tracked it.',
    },
    15: {
        legend: 'Weigh a comment',
        options: Object.keys(comments),
        stacked: true,
        initial: Object.keys(comments)[0],
        result: (name) => {
            const { positive, meaning } = comments[name]
            const good = positive > 0.5
            return {
                title: `${good ? 'Positive' : 'Negative'}, ${((good ? positive : 1 - positive) * 100).toFixed(1)}% sure.`,
                alarm: !good,
                text: `It means “${meaning}”.`,
            }
        },
        note: 'Real scores from the live demo.',
    },
    18: {
        legend: 'You are the reviewer: block this card?',
        options: Object.keys(decisions),
        initial: 'Waiting',
        result: (name) => ({ text: decisions[name].reply }),
        note: 'Taken from real runs of the agent, on synthetic bank data.',
    },
    17: {
        legend: 'Open a room',
        options: Object.keys(rooms),
        initial: 'Health',
        result: (name) => {
            const { frames, from, to, text } = rooms[name]
            return { title: `${frames.length} inventions, ${from} to ${to}:`, text: `${text}.` }
        },
        note: 'Built from the museum’s real floor plan.',
    },
}

export const initialChoices = Object.fromEntries(Object.entries(panels).map(([id, p]) => [id, p.initial]))

export default function Panel({ id, choice, onChoose }) {
    const { legend, options, stacked, result, note } = panels[id]
    const { title, alarm, text } = result?.(choice) ?? {}
    return (
        <fieldset className={`picker${stacked ? ' stacked' : ''}${options.length % 3 === 0 ? ' thirds' : ''}`}>
            <legend>{legend}</legend>
            <div>
                {options.map((option) => (
                    <label key={option}>
                        <input type="radio" name={`panel-${id}`} checked={choice === option} onChange={() => onChoose(id, option)} />
                        <span dir="auto">{option}</span>
                    </label>
                ))}
            </div>
            {text && (
                <p className="result" aria-live="polite">
                    {title && <strong className={alarm ? 'alarm' : undefined}>{title}</strong>} {text}
                </p>
            )}
            <p>{note}</p>
        </fieldset>
    )
}
