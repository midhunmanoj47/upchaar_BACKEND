// routes/queue.js — Queue management endpoints
import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getQueueState, setQueueState } from '../lib/queueState.js';
import { estimateWait } from '../lib/waitTime.js';
import { getIO } from '../lib/socket.js';

const router = Router();

/**
 * @swagger
 * /api/v1/queue/{dept_id}:
 *   get:
 *     summary: Get full queue list for a department
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: dept_id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Queue list
 */
router.get('/:dept_id', requireAuth, requireRole('doctor', 'admin'), async (req, res, next) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const steps = await prisma.journeyStep.findMany({
            where: {
                departmentId: req.params.dept_id,
                status: { in: ['in_queue', 'in_progress'] },
                visit: { visitDate: { gte: today, lt: tomorrow } },
            },
            include: {
                visit: {
                    include: {
                        patient: { select: { id: true, name: true, upchaarId: true, age: true, gender: true } },
                    },
                },
            },
            orderBy: { tokenNo: 'asc' },
        });

        res.json({ success: true, data: steps });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/queue/{dept_id}/done:
 *   post:
 *     summary: Mark current token as done
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: dept_id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [journey_step_id]
 *             properties:
 *               journey_step_id: { type: string }
 *     responses:
 *       200:
 *         description: Token marked done
 */
router.post('/:dept_id/done', requireAuth, requireRole('doctor', 'admin'), async (req, res, next) => {
    try {
        const { journey_step_id } = req.body;
        const deptId = req.params.dept_id;

        // Mark journey step as done
        const now = new Date();
        const step = await prisma.journeyStep.update({
            where: { id: journey_step_id },
            data: { status: 'done', completedAt: now },
            include: {
                visit: { include: { patient: true } },
            },
        });

        // Calculate duration
        const durationSecs = step.startedAt
            ? Math.round((now - new Date(step.startedAt)) / 1000)
            : null;

        // Save queue event
        await prisma.queueEvent.create({
            data: {
                departmentId: deptId,
                journeyStepId: journey_step_id,
                tokenNo: step.tokenNo || 0,
                eventType: 'done',
                durationSecs,
            },
        });

        // Advance in-memory queue
        const state = getQueueState(deptId);
        state.tokens = state.tokens.filter((t) => t !== step.tokenNo);
        if (state.tokens.length > 0) {
            state.currentToken = state.tokens[0];
            // Mark next step as in_progress
            const nextStep = await prisma.journeyStep.findFirst({
                where: { departmentId: deptId, tokenNo: state.currentToken, status: 'in_queue' },
            });
            if (nextStep) {
                await prisma.journeyStep.update({
                    where: { id: nextStep.id },
                    data: { status: 'in_progress', startedAt: new Date() },
                });
            }
        } else {
            state.currentToken = 0;
        }
        setQueueState(deptId, state);

        // Emit socket events
        try {
            const io = getIO();
            const waitInfo = await estimateWait(deptId, null);

            io.to(`dept:${deptId}`).emit('queue:token_update', {
                departmentId: deptId,
                currentToken: state.currentToken,
                tokensAhead: state.tokens.length,
                displayText: waitInfo.displayText,
            });

            io.to(`patient:${step.visit.patientId}`).emit('journey:step_done', {
                journeyStepId: step.id,
                departmentId: deptId,
            });

            // Check if all steps are done → visit complete
            const pendingSteps = await prisma.journeyStep.count({
                where: {
                    visitId: step.visitId,
                    status: { notIn: ['done', 'skipped'] },
                },
            });

            if (pendingSteps === 0) {
                await prisma.visit.update({
                    where: { id: step.visitId },
                    data: { status: 'completed' },
                });
                io.to(`patient:${step.visit.patientId}`).emit('journey:visit_complete', {
                    visitId: step.visitId,
                });
            }
        } catch { }

        res.json({ success: true, data: { message: 'Token marked done' } });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/queue/{dept_id}/skip:
 *   post:
 *     summary: Skip a token (move to end of queue)
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: dept_id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token_no]
 *             properties:
 *               token_no: { type: integer }
 *     responses:
 *       200:
 *         description: Token skipped
 */
router.post('/:dept_id/skip', requireAuth, requireRole('doctor', 'admin'), async (req, res, next) => {
    try {
        const { token_no } = req.body;
        const deptId = req.params.dept_id;

        // Move token to end
        const state = getQueueState(deptId);
        state.tokens = state.tokens.filter((t) => t !== token_no);
        state.tokens.push(token_no);
        if (state.tokens.length > 0) {
            state.currentToken = state.tokens[0];
        }
        setQueueState(deptId, state);

        // Save skip event
        const step = await prisma.journeyStep.findFirst({
            where: { departmentId: deptId, tokenNo: token_no },
            orderBy: { createdAt: 'desc' },
        });

        if (step) {
            await prisma.queueEvent.create({
                data: {
                    departmentId: deptId,
                    journeyStepId: step.id,
                    tokenNo: token_no,
                    eventType: 'skipped',
                },
            });
        }

        // Emit socket
        try {
            const waitInfo = await estimateWait(deptId, null);
            getIO().to(`dept:${deptId}`).emit('queue:token_update', {
                departmentId: deptId,
                currentToken: state.currentToken,
                tokensAhead: state.tokens.length,
                displayText: waitInfo.displayText,
            });
        } catch { }

        res.json({ success: true, data: { message: 'Token skipped' } });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/queue/{dept_id}/pause:
 *   post:
 *     summary: Pause queue
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: dept_id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Queue paused
 */
router.post('/:dept_id/pause', requireAuth, requireRole('doctor', 'admin'), async (req, res, next) => {
    try {
        const deptId = req.params.dept_id;
        const state = getQueueState(deptId);
        state.isPaused = true;
        setQueueState(deptId, state);

        try {
            getIO().to(`dept:${deptId}`).emit('queue:paused', { departmentId: deptId });
        } catch { }

        res.json({ success: true, data: { message: 'Queue paused' } });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/queue/{dept_id}/resume:
 *   post:
 *     summary: Resume queue
 *     tags: [Queue]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: dept_id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Queue resumed
 */
router.post('/:dept_id/resume', requireAuth, requireRole('doctor', 'admin'), async (req, res, next) => {
    try {
        const deptId = req.params.dept_id;
        const state = getQueueState(deptId);
        state.isPaused = false;
        setQueueState(deptId, state);

        try {
            const waitInfo = await estimateWait(deptId, null);
            getIO().to(`dept:${deptId}`).emit('queue:resumed', {
                departmentId: deptId,
                currentToken: state.currentToken,
                tokensAhead: state.tokens.length,
                displayText: waitInfo.displayText,
            });
        } catch { }

        res.json({ success: true, data: { message: 'Queue resumed' } });
    } catch (err) {
        next(err);
    }
});

export default router;
