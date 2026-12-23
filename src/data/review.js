// A real run of the agent on synthetic bank data (trace thr-8ed4bed2a973, approved), paused at
// its approval step. The rejection reply comes from another run (thr-929e0e5ff427). Both shortened.
export const steps = [
    { gate: 'Intent', text: 'Lost or stolen card', detail: '98.8% sure' },
    { gate: 'FAQ', text: 'Finds the rule to follow', detail: 'FAQ-006' },
    { gate: 'Tool', text: 'Asks to block card 0634', detail: 'on hold' },
    { gate: 'Human', text: 'Your decision', detail: '' },
]

export const decisions = {
    Waiting: { reply: 'The agent has prepared the block, but it cannot run it alone. It is waiting for you.' },
    Approve: { reply: '“Our team has confirmed the block of your card ending 0634. A replacement card is on its way.”' },
    Reject: { reply: '“A team member did not approve this request. I have passed your conversation to our support team.”' },
}
