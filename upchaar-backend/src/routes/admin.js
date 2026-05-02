// routes/admin.js — Admin endpoints
import { Router } from 'express';
import bcryptjs from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { getQueueState } from '../lib/queueState.js';

const router = Router();

// All admin routes require auth + admin role
router.use(requireAuth, requireRole('admin'));

/**
 * @swagger
 * /api/v1/admin/hospitals:
 *   post:
 *     summary: Create hospital
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, latitude, longitude]
 *     responses:
 *       200:
 *         description: Hospital created
 */
router.post('/hospitals', async (req, res, next) => {
    try {
        const hospital = await prisma.hospital.create({ data: req.body });
        res.json({ success: true, data: hospital });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/hospitals/{id}:
 *   patch:
 *     summary: Update hospital
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Hospital updated
 */
router.patch('/hospitals/:id', async (req, res, next) => {
    try {
        const hospital = await prisma.hospital.update({
            where: { id: req.params.id },
            data: req.body,
        });
        res.json({ success: true, data: hospital });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/hospitals/{id}/beds:
 *   patch:
 *     summary: Update bed availability
 *     tags: [Admin]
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
 *               bedsAvailable: { type: integer }
 *               bedsTotal: { type: integer }
 *     responses:
 *       200:
 *         description: Beds updated
 */
router.patch('/hospitals/:id/beds', async (req, res, next) => {
    try {
        const { bedsAvailable, bedsTotal } = req.body;
        const data = { bedsUpdatedAt: new Date() };
        if (bedsAvailable !== undefined) data.bedsAvailable = bedsAvailable;
        if (bedsTotal !== undefined) data.bedsTotal = bedsTotal;

        const hospital = await prisma.hospital.update({
            where: { id: req.params.id },
            data,
        });
        res.json({ success: true, data: hospital });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/departments:
 *   post:
 *     summary: Create department
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Department created
 */
router.post('/departments', async (req, res, next) => {
    try {
        const dept = await prisma.department.create({ data: req.body });
        res.json({ success: true, data: dept });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/departments/{id}:
 *   patch:
 *     summary: Update department
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Department updated
 */
router.patch('/departments/:id', async (req, res, next) => {
    try {
        const dept = await prisma.department.update({
            where: { id: req.params.id },
            data: req.body,
        });
        res.json({ success: true, data: dept });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/doctors:
 *   post:
 *     summary: Create doctor
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Doctor created
 */
router.post('/doctors', async (req, res, next) => {
    try {
        const doctor = await prisma.doctor.create({ data: req.body });
        res.json({ success: true, data: doctor });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/doctors/{id}:
 *   patch:
 *     summary: Update doctor
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Doctor updated
 */
router.patch('/doctors/:id', async (req, res, next) => {
    try {
        const doctor = await prisma.doctor.update({
            where: { id: req.params.id },
            data: req.body,
        });
        res.json({ success: true, data: doctor });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/wait-history:
 *   post:
 *     summary: Upsert wait history
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [hospital_id, day_of_week, avg_wait_mins]
 *             properties:
 *               hospital_id: { type: string }
 *               day_of_week: { type: integer }
 *               avg_wait_mins: { type: integer }
 *     responses:
 *       200:
 *         description: Wait history upserted
 */
router.post('/wait-history', async (req, res, next) => {
    try {
        const { hospital_id, day_of_week, avg_wait_mins } = req.body;
        const record = await prisma.hospitalWaitHistory.upsert({
            where: {
                hospitalId_dayOfWeek: {
                    hospitalId: hospital_id,
                    dayOfWeek: day_of_week,
                },
            },
            update: { avgWaitMins: avg_wait_mins, updatedAt: new Date() },
            create: {
                hospitalId: hospital_id,
                dayOfWeek: day_of_week,
                avgWaitMins: avg_wait_mins,
            },
        });
        res.json({ success: true, data: record });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/blood-bank/{hospital_id}:
 *   patch:
 *     summary: Update blood bank units
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: hospital_id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [blood_type, units_available]
 *             properties:
 *               blood_type: { type: string }
 *               units_available: { type: integer }
 *     responses:
 *       200:
 *         description: Blood bank updated
 */
router.patch('/blood-bank/:hospital_id', async (req, res, next) => {
    try {
        const { blood_type, units_available } = req.body;
        const existing = await prisma.bloodBank.findFirst({
            where: { hospitalId: req.params.hospital_id, bloodType: blood_type },
        });

        let record;
        if (existing) {
            record = await prisma.bloodBank.update({
                where: { id: existing.id },
                data: { unitsAvailable: units_available, updatedAt: new Date() },
            });
        } else {
            record = await prisma.bloodBank.create({
                data: {
                    hospitalId: req.params.hospital_id,
                    bloodType: blood_type,
                    unitsAvailable: units_available,
                },
            });
        }
        res.json({ success: true, data: record });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/staff:
 *   post:
 *     summary: Create staff account
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, role, phone, password, hospitalId]
 *             properties:
 *               name: { type: string }
 *               role: { type: string, enum: [doctor, admin] }
 *               phone: { type: string }
 *               password: { type: string }
 *               hospitalId: { type: string }
 *               doctorId: { type: string }
 *     responses:
 *       200:
 *         description: Staff created
 */
router.post('/staff', async (req, res, next) => {
    try {
        const { name, role, phone, password, hospitalId, doctorId } = req.body;
        const hashedPassword = await bcryptjs.hash(password, 10);
        const staff = await prisma.staff.create({
            data: { name, role, phone, password: hashedPassword, hospitalId, doctorId },
        });
        const { password: _, ...staffData } = staff;
        res.json({ success: true, data: staffData });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/staff:
 *   get:
 *     summary: List staff accounts
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Staff list
 */
router.get('/staff', async (req, res, next) => {
    try {
        const staff = await prisma.staff.findMany({
            select: { id: true, name: true, role: true, phone: true, hospitalId: true, doctorId: true, createdAt: true },
        });
        res.json({ success: true, data: staff });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/admin/dashboard:
 *   get:
 *     summary: Get admin dashboard stats
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard stats
 */
router.get('/dashboard', async (req, res, next) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        // Patients today
        const patientsToday = await prisma.visit.count({
            where: { visitDate: { gte: today, lt: tomorrow } },
        });

        // Get all departments for this hospital
        const hospitalId = req.user.hospitalId;
        const departments = await prisma.department.findMany({
            where: { hospitalId, isActive: true },
        });

        // Compute queue stats from in-memory state
        let totalTokensAhead = 0;
        let activeQueues = 0;
        let busiestDept = { name: 'N/A', queueLength: 0 };

        const deptStatus = departments.map((dept) => {
            const state = getQueueState(dept.id);
            const queueLength = state.tokens.length;
            if (queueLength > 0) activeQueues++;
            totalTokensAhead += queueLength;
            if (queueLength > busiestDept.queueLength) {
                busiestDept = { name: dept.name, queueLength };
            }
            return {
                departmentId: dept.id,
                name: dept.name,
                queueLength,
                currentToken: state.currentToken,
                isPaused: state.isPaused,
            };
        });

        const avgWait = activeQueues > 0 ? Math.round(totalTokensAhead / activeQueues) : 0;

        res.json({
            success: true,
            data: {
                patientsToday,
                activeQueues,
                avgWait,
                busiestDept,
                departmentStatus: deptStatus,
            },
        });
    } catch (err) {
        next(err);
    }
});

export default router;
