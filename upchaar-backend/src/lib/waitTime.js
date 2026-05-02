// lib/waitTime.js — Wait time estimation using historical queue data
import prisma from './prisma.js';
import { getQueueState } from './queueState.js';

export async function estimateWait(departmentId, patientTokenNo) {
    const state = getQueueState(departmentId);
    const ahead = patientTokenNo
        ? Math.max(0, state.tokens.indexOf(patientTokenNo))
        : state.tokens.length;

    // Get last 15 completed events for this dept
    const events = await prisma.queueEvent.findMany({
        where: { departmentId, eventType: 'done' },
        orderBy: { createdAt: 'desc' },
        take: 15,
        select: { durationSecs: true },
    });

    if (events.length < 3) {
        return { tokensAhead: ahead, estimatedMinutes: null, displayText: null };
    }

    const avg =
        events.reduce((s, r) => s + (r.durationSecs ?? 0), 0) / events.length;
    const est = Math.round((ahead * avg) / 60);

    return {
        tokensAhead: ahead,
        estimatedMinutes: est,
        displayText: `~${Math.max(0, est - 10)}-${est + 10} minutes`,
    };
}
