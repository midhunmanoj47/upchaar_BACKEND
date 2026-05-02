// routes/bloodbank.js — Blood bank public endpoints
import { Router } from 'express';
import prisma from '../lib/prisma.js';

const router = Router();

/**
 * @swagger
 * /api/v1/blood-bank/{hospital_id}:
 *   get:
 *     summary: Get blood bank availability for a hospital
 *     tags: [Blood Bank]
 *     parameters:
 *       - in: path
 *         name: hospital_id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Blood bank data
 */
router.get('/:hospital_id', async (req, res, next) => {
    try {
        const data = await prisma.bloodBank.findMany({
            where: { hospitalId: req.params.hospital_id },
            orderBy: { bloodType: 'asc' },
        });
        res.json({ success: true, data });
    } catch (err) {
        next(err);
    }
});

export default router;
