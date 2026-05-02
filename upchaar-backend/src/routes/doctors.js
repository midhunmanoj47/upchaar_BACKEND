// routes/doctors.js — Doctor endpoints
import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getIO } from '../lib/socket.js';

const router = Router();

/**
 * @swagger
 * /api/v1/doctors:
 *   get:
 *     summary: List doctors
 *     tags: [Doctors]
 *     parameters:
 *       - in: query
 *         name: hospital_id
 *         schema: { type: string }
 *       - in: query
 *         name: department_id
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: List of doctors
 */
router.get('/', async (req, res, next) => {
    try {
        const { hospital_id, department_id } = req.query;
        const where = {};
        if (hospital_id) where.hospitalId = hospital_id;
        if (department_id) where.departmentId = department_id;

        const doctors = await prisma.doctor.findMany({
            where,
            include: {
                department: { select: { id: true, name: true } },
            },
        });
        res.json({ success: true, data: doctors });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/doctors/{id}/schedule:
 *   get:
 *     summary: Get doctor's weekly schedule
 *     tags: [Doctors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Weekly schedule
 */
router.get('/:id/schedule', async (req, res, next) => {
    try {
        const schedules = await prisma.doctorSchedule.findMany({
            where: { doctorId: req.params.id },
            orderBy: { dayOfWeek: 'asc' },
        });

        const today = new Date().getDay();
        const todaySlots = schedules.filter((s) => s.dayOfWeek === today);

        res.json({ success: true, data: { schedule: schedules, todaySlots } });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/doctors/{id}/availability:
 *   patch:
 *     summary: Toggle doctor availability
 *     tags: [Doctors]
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
 *             properties:
 *               is_available: { type: boolean }
 *     responses:
 *       200:
 *         description: Updated doctor
 */
router.patch('/:id/availability', requireAuth, requireRole('doctor'), async (req, res, next) => {
    try {
        const { is_available } = req.body;
        const doctor = await prisma.doctor.update({
            where: { id: req.params.id },
            data: { isAvailable: is_available },
            include: { department: { select: { id: true, name: true } } },
        });

        // Emit to department room
        try {
            getIO().to(`dept:${doctor.departmentId}`).emit('doctor:availability', {
                doctorId: doctor.id,
                name: doctor.name,
                isAvailable: doctor.isAvailable,
            });
        } catch { }

        res.json({ success: true, data: doctor });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/doctors/{id}/queue:
 *   get:
 *     summary: Get waiting patients for doctor's department today
 *     tags: [Doctors]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Waiting journey steps
 */
router.get('/:id/queue', requireAuth, requireRole('doctor', 'admin'), async (req, res, next) => {
    try {
        const doctor = await prisma.doctor.findUnique({ where: { id: req.params.id } });
        if (!doctor) {
            return res.status(404).json({ success: false, error: 'Doctor not found' });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const steps = await prisma.journeyStep.findMany({
            where: {
                departmentId: doctor.departmentId,
                status: { in: ['in_queue', 'in_progress'] },
                visit: {
                    visitDate: { gte: today, lt: tomorrow },
                },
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

export default router;
