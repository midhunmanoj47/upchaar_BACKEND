// routes/prescriptions.js — Prescription with auto journey step creation
import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getNextToken, getQueueState, setQueueState } from '../lib/queueState.js';
import { getIO } from '../lib/socket.js';

const router = Router();

// Helper: create journey step and assign token
async function createJourneyStepAndAssignToken(visitId, departmentId) {
    const existingSteps = await prisma.journeyStep.count({ where: { visitId } });
    const stepOrder = existingSteps + 1;
    const tokenNo = getNextToken(departmentId);

    const step = await prisma.journeyStep.create({
        data: {
            visitId,
            departmentId,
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
    const state = getQueueState(departmentId);
    state.tokens.push(tokenNo);
    state.tokens.sort((a, b) => a - b);
    if (state.currentToken === 0) state.currentToken = tokenNo;
    setQueueState(departmentId, state);

    return step;
}

/**
 * @swagger
 * /api/v1/prescriptions:
 *   post:
 *     summary: Create prescription with auto journey step creation
 *     tags: [Prescriptions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [visit_id, journey_step_id]
 *             properties:
 *               visit_id: { type: string }
 *               journey_step_id: { type: string }
 *               pharmacy_needed: { type: boolean }
 *               lab_tests: { type: array, items: { type: string } }
 *               referral_department_id: { type: string }
 *               doctor_notes: { type: string }
 *     responses:
 *       200:
 *         description: Prescription created with new journey steps
 */
router.post('/', requireAuth, requireRole('doctor'), async (req, res, next) => {
    try {
        const {
            visit_id,
            journey_step_id,
            pharmacy_needed,
            lab_tests,
            referral_department_id,
            doctor_notes,
        } = req.body;

        // 1. Save prescription
        const rx = await prisma.prescription.create({
            data: {
                visitId: visit_id,
                journeyStepId: journey_step_id,
                doctorId: req.user.doctorId,
                pharmacyNeeded: pharmacy_needed || false,
                doctorNotes: doctor_notes || null,
            },
        });

        // 2. Save lab orders
        if (lab_tests?.length) {
            await prisma.labOrder.createMany({
                data: lab_tests.map((t) => ({ prescriptionId: rx.id, testName: t })),
            });
        }

        // 3. Save referral
        if (referral_department_id) {
            await prisma.referral.create({
                data: {
                    prescriptionId: rx.id,
                    toDepartmentId: referral_department_id,
                },
            });
        }

        // 4. Auto-create journey steps
        const visit = await prisma.visit.findUnique({ where: { id: visit_id } });
        const newSteps = [];

        if (pharmacy_needed) {
            const pharmDept = await prisma.department.findFirst({
                where: { hospitalId: visit.hospitalId, iconKey: 'pharmacy', isActive: true },
            });
            if (pharmDept) {
                newSteps.push(await createJourneyStepAndAssignToken(visit_id, pharmDept.id));
            }
        }

        if (lab_tests?.length) {
            const labDept = await prisma.department.findFirst({
                where: { hospitalId: visit.hospitalId, iconKey: 'pathology', isActive: true },
            });
            if (labDept) {
                newSteps.push(await createJourneyStepAndAssignToken(visit_id, labDept.id));
            }
        }

        if (referral_department_id) {
            newSteps.push(await createJourneyStepAndAssignToken(visit_id, referral_department_id));
        }

        // 5. Notify patient via Socket.io
        try {
            getIO().to(`patient:${visit.patientId}`).emit('journey:step_added', { newSteps });
        } catch { }

        res.json({ success: true, data: { prescription: rx, newSteps } });
    } catch (err) {
        next(err);
    }
});

export default router;
