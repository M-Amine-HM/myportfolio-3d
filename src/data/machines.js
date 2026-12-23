// Real machines from the held-out test set of the AI4I 2020 data (rows the model never
// trained on). `risk` is the failure probability given by the project's trained LightGBM model.
export const ALARM_AT = 0.66

// Physical failure limits, as in the project's src/features.py. Strain limit is for type L.
const LIMITS = { gap: 8.6, rpm: 1380, powerLow: 3500, powerHigh: 9000, strain: 11000 }

const reading = (airTemp, processTemp, rpm, torque, wear, risk) => {
    const gap = processTemp - airTemp
    const power = (torque * rpm * 2 * Math.PI) / 60
    const strain = wear * torque
    return {
        rpm,
        torque,
        wear,
        gap,
        power,
        strain,
        risk,
        // How much of each limit is used up: above 1 the machine is past it.
        load: {
            Heat: Math.min(LIMITS.gap / gap, LIMITS.rpm / rpm),
            Power: Math.max(LIMITS.powerLow / power, power / LIMITS.powerHigh),
            Overstrain: strain / LIMITS.strain,
        },
    }
}

export const machines = {
    Healthy: {
        ...reading(299.9, 311.3, 1504, 40.7, 20, 0.0003),
        reason: 'Heat, power and strain are all inside their limits.',
    },
    Heat: {
        ...reading(302.5, 310.9, 1330, 56.9, 97, 0.99),
        reason: 'It turns slowly and is only 8.4\u00a0K warmer than the air, too little to shed its heat.',
    },
    Power: {
        ...reading(300.4, 311.6, 1200, 76.6, 3, 0.95),
        reason: 'It draws 9,626\u00a0W, over the 9,000\u00a0W limit.',
    },
    Overstrain: {
        ...reading(303.8, 313.1, 1256, 58.7, 213, 0.96),
        reason: 'The tool has 213 minutes of wear and is still pushed at 58.7\u00a0Nm.',
    },
}

export const riskText = (risk) => (risk < 0.01 ? 'under 1%' : `${Math.round(risk * 100)}%`)
