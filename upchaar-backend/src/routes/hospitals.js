// routes/hospitals.js — Hospital endpoints
import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { distanceKm } from '../lib/haversine.js';
import { getQueueState } from '../lib/queueState.js';
import { estimateWait } from '../lib/waitTime.js';

const router = Router();

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * @swagger
 * /api/v1/hospitals:
 *   get:
 *     summary: List hospitals sorted by distance
 *     tags: [Hospitals]
 *     parameters:
 *       - in: query
 *         name: lat
 *         schema: { type: number }
 *       - in: query
 *         name: lng
 *         schema: { type: number }
 *       - in: query
 *         name: radius_km
 *         schema: { type: number, default: 20 }
 *     responses:
 *       200:
 *         description: List of hospitals
 */
router.get('/', async (req, res, next) => {
    try {
        const { lat, lng, radius_km = 20 } = req.query;
        const hospitals = await prisma.hospital.findMany({
            where: { isActive: true },
            include: { departments: { where: { isActive: true }, select: { id: true, name: true } } },
        });

        let result = hospitals.map((h) => {
            const distance = lat && lng
                ? distanceKm(parseFloat(lat), parseFloat(lng), parseFloat(h.latitude), parseFloat(h.longitude))
                : null;
            return { ...h, distance_km: distance };
        });

        if (lat && lng) {
            result = result
                .filter((h) => h.distance_km <= parseFloat(radius_km))
                .sort((a, b) => a.distance_km - b.distance_km);
        }

        res.json({ success: true, data: result });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/hospitals/{id}:
 *   get:
 *     summary: Get hospital details (Know More)
 *     tags: [Hospitals]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Full hospital details
 */
router.get('/:id', async (req, res, next) => {
    try {
        const hospital = await prisma.hospital.findUnique({
            where: { id: req.params.id },
            include: {
                departments: {
                    where: { isActive: true },
                    select: {
                        id: true, name: true, nameHindi: true, iconKey: true,
                        block: true, floor: true, roomNo: true, shortDescription: true,
                    },
                },
                waitHistory: {
                    orderBy: { dayOfWeek: 'asc' },
                    select: { dayOfWeek: true, avgWaitMins: true },
                },
            },
        });

        if (!hospital) {
            return res.status(404).json({ success: false, error: 'Hospital not found' });
        }

        const result = {
            ...hospital,
            googleMapsUrl: `https://www.google.com/maps?q=${hospital.latitude},${hospital.longitude}`,
            waitHistory: hospital.waitHistory.map((w) => ({
                dayOfWeek: w.dayOfWeek,
                dayName: DAY_NAMES[w.dayOfWeek],
                avgWaitMins: w.avgWaitMins,
            })),
        };

        res.json({ success: true, data: result });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/hospitals/{id}/wait-history:
 *   get:
 *     summary: Get hospital wait history
 *     tags: [Hospitals]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: 7-day wait history
 */
router.get('/:id/wait-history', async (req, res, next) => {
    try {
        const history = await prisma.hospitalWaitHistory.findMany({
            where: { hospitalId: req.params.id },
            orderBy: { dayOfWeek: 'asc' },
        });

        const result = history.map((w) => ({
            dayOfWeek: w.dayOfWeek,
            dayName: DAY_NAMES[w.dayOfWeek],
            avgWaitMins: w.avgWaitMins,
        }));

        res.json({ success: true, data: result });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/hospitals/{id}/departments:
 *   get:
 *     summary: Get hospital departments
 *     tags: [Hospitals]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Active departments
 */
router.get('/:id/departments', async (req, res, next) => {
    try {
        const departments = await prisma.department.findMany({
            where: { hospitalId: req.params.id, isActive: true },
        });
        res.json({ success: true, data: departments });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/hospitals/{id}/blood-bank:
 *   get:
 *     summary: Get blood bank availability
 *     tags: [Hospitals]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Blood bank data
 */
router.get('/:id/blood-bank', async (req, res, next) => {
    try {
        const bloodBank = await prisma.bloodBank.findMany({
            where: { hospitalId: req.params.id },
        });
        res.json({ success: true, data: bloodBank });
    } catch (err) {
        next(err);
    }
});

export default router;
