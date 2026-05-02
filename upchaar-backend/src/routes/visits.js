// routes/visits.js — Visit & Journey endpoints
import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { getNextToken, getQueueState, setQueueState } from '../lib/queueState.js';
import { estimateWait } from '../lib/waitTime.js';

const router = Router();

/**
 * @swagger
 * /api/v1/visits:
 *   post:
 *     summary: Create a new visit
 *     tags: [Visits]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [hospital_id]
 *             properties:
 *               hospital_id: { type: string }
 *               patient_id: { type: string }
 *     responses:
 *       200:
 *         description: Visit created
 */
router.post('/', requireAuth, async (req, res, next) => {
    try {
        const { hospital_id, patient_id } = req.body;
        const patientId = patient_id || req.user.id;

        const visit = await prisma.visit.create({
            data: {
                patientId,
                hospitalId: hospital_id,
            },
        });

        res.json({ success: true, data: { visitId: visit.id } });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/visits/{id}/journey:
 *   get:
 *     summary: Get ordered journey steps for a visit
 *     tags: [Visits]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Journey steps with wait estimates
 */
router.get('/:id/journey', async (req, res, next) => {
    try {
        const steps = await prisma.journeyStep.findMany({
            where: { visitId: req.params.id },
            include: {
                department: {
                    select: {
                        id: true, name: true, nameHindi: true,
                        block: true, floor: true, roomNo: true, navigationNote: true,
                    },
                },
                doctor: { select: { id: true, name: true, specialization: true } },
            },
            orderBy: { stepOrder: 'asc' },
        });

        // Add wait estimates
        const stepsWithWait = await Promise.all(
            steps.map(async (step) => {
                const waitInfo = step.tokenNo
                    ? await estimateWait(step.departmentId, step.tokenNo)
                    : { tokensAhead: null, displayText: null };
                return { ...step, waitEstimate: waitInfo };
            })
        );

        res.json({ success: true, data: stepsWithWait });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/visits/{id}/steps:
 *   post:
 *     summary: Add a journey step (assign token)
 *     tags: [Visits]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [department_id]
 *             properties:
 *               department_id: { type: string }
 *               doctor_id: { type: string }
 *     responses:
 *       200:
 *         description: Journey step created with token
 */
router.post('/:id/steps', requireAuth, async (req, res, next) => {
    try {
        const { department_id, doctor_id } = req.body;
        const visitId = req.params.id;

        // Get step order
        const existingSteps = await prisma.journeyStep.count({ where: { visitId } });
        const stepOrder = existingSteps + 1;

        // Assign token
        const tokenNo = getNextToken(department_id);

        // Create journey step
        const step = await prisma.journeyStep.create({
            data: {
                visitId,
                departmentId: department_id,
                doctorId: doctor_id || null,
                tokenNo,
                status: 'in_queue',
                stepOrder,
                queueJoinedAt: new Date(),
            },
            include: {
                department: { select: { id: true, name: true, nameHindi: true, block: true, floor: true, roomNo: true } },
            },
        });

        // Add to in-memory queue
        const state = getQueueState(department_id);
        state.tokens.push(tokenNo);
        state.tokens.sort((a, b) => a - b);
        if (state.currentToken === 0) state.currentToken = tokenNo;
        setQueueState(department_id, state);

        res.json({ success: true, data: step });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/appointments:
 *   post:
 *     summary: Book an appointment
 *     tags: [Visits]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patient_id, doctor_id, date, type]
 *             properties:
 *               patient_id: { type: string }
 *               doctor_id: { type: string }
 *               date: { type: string, format: date }
 *               type: { type: string, enum: [in_person, telemedicine] }
 *     responses:
 *       200:
 *         description: Appointment booked
 */
router.post('/appointments', requireAuth, async (req, res, next) => {
    try {
        const { patient_id, doctor_id, date, type } = req.body;

        const doctor = await prisma.doctor.findUnique({ where: { id: doctor_id } });
        if (!doctor) {
            return res.status(404).json({ success: false, error: 'Doctor not found' });
        }

        // Create visit for the appointment date
        const visit = await prisma.visit.create({
            data: {
                patientId: patient_id || req.user.id,
                hospitalId: doctor.hospitalId,
                visitDate: new Date(date),
            },
        });

        const tokenNo = getNextToken(doctor.departmentId);

        const step = await prisma.journeyStep.create({
            data: {
                visitId: visit.id,
                departmentId: doctor.departmentId,
                doctorId: doctor_id,
                tokenNo,
                status: 'pending',
                stepOrder: 1,
                notes: `Appointment type: ${type}`,
            },
        });

        res.json({ success: true, data: { appointment: step, visitId: visit.id, tokenNo } });
    } catch (err) {
        next(err);
    }
});

export default router;
