// routes/departments.js — Department endpoints
import { Router } from 'express';
import { getQueueState } from '../lib/queueState.js';
import { estimateWait } from '../lib/waitTime.js';

const router = Router();

/**
 * @swagger
 * /api/v1/departments/{id}/queue-status:
 *   get:
 *     summary: Get queue status for a department
 *     tags: [Departments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Current queue status
 */
router.get('/:id/queue-status', async (req, res, next) => {
    try {
        const state = getQueueState(req.params.id);
        const waitInfo = await estimateWait(req.params.id, null);

        res.json({
            success: true,
            data: {
                currentToken: state.currentToken,
                tokensAhead: state.tokens.length,
                isPaused: state.isPaused,
                displayText: waitInfo.displayText,
            },
        });
    } catch (err) {
        next(err);
    }
});

export default router;
