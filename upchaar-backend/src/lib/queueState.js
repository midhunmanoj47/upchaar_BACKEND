// lib/queueState.js — In-memory Map replacing Redis for prototype
// Structure per department:
// queueState.set(deptId, {
//   currentToken: 5,
//   tokens: [6, 7, 8],   // sorted array of waiting token numbers
//   isPaused: false
// })

const queueState = new Map();

export function getQueueState(deptId) {
    return queueState.get(deptId) ?? { currentToken: 0, tokens: [], isPaused: false };
}

export function setQueueState(deptId, state) {
    queueState.set(deptId, state);
}

// Token counter per department per day (resets on restart)
const tokenCounters = new Map();

export function getNextToken(deptId) {
    const today = new Date().toISOString().split('T')[0];
    const key = `${deptId}:${today}`;
    const current = tokenCounters.get(key) ?? 0;
    const next = current + 1;
    tokenCounters.set(key, next);
    return next;
}
