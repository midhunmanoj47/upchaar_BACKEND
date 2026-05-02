// routes/auth.js — Authentication endpoints
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import prisma from '../lib/prisma.js';
import { generateUpchaarId } from '../lib/upchaarId.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * @swagger
 * /api/v1/auth/register:
 *   post:
 *     summary: Register a new patient
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, phone]
 *             properties:
 *               name: { type: string }
 *               phone: { type: string }
 *               age: { type: integer }
 *               gender: { type: string }
 *               language_pref: { type: string }
 *     responses:
 *       200:
 *         description: Patient registered successfully
 */
router.post('/register', async (req, res, next) => {
    try {
        const { name, phone, age, gender, language_pref } = req.body;

        // Check if phone already exists
        const existing = await prisma.patient.findUnique({ where: { phone } });
        if (existing) {
            return res.status(400).json({ success: false, error: 'Phone already registered' });
        }

        const upchaarId = await generateUpchaarId();
        const patient = await prisma.patient.create({
            data: {
                upchaarId,
                name,
                phone,
                age: age ? parseInt(age) : null,
                gender: gender || null,
                languagePref: language_pref || 'hi',
            },
        });

        const token = jwt.sign(
            { id: patient.id, phone: patient.phone, role: 'patient' },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({ success: true, data: { patient, token } });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/auth/request-otp:
 *   post:
 *     summary: Request OTP for login (always 1234 for prototype)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [phone]
 *             properties:
 *               phone: { type: string }
 *     responses:
 *       200:
 *         description: OTP sent
 */
router.post('/request-otp', async (req, res, next) => {
    try {
        const { phone } = req.body;

        // Guard: phone must belong to an existing patient
        const patient = await prisma.patient.findUnique({ where: { phone } });
        if (!patient) {
            return res.status(404).json({
                success: false,
                error: 'Phone not registered. Please register first.',
            });
        }

        // Delete any previous unused OTP for this phone
        await prisma.otpSession.deleteMany({
            where: { phone, used: false },
        });

        await prisma.otpSession.create({
            data: {
                phone,
                otpCode: '1234',
                expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
            },
        });

        res.json({ success: true, data: { message: 'OTP sent' } });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/auth/verify-otp:
 *   post:
 *     summary: Verify OTP and get JWT
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [phone, otp]
 *             properties:
 *               phone: { type: string }
 *               otp: { type: string }
 *     responses:
 *       200:
 *         description: OTP verified, JWT returned
 */
router.post('/verify-otp', async (req, res, next) => {
    try {
        const { phone, otp } = req.body;

        const session = await prisma.otpSession.findFirst({
            where: {
                phone,
                otpCode: otp,
                used: false,
                expiresAt: { gt: new Date() },
            },
            orderBy: { createdAt: 'desc' },
        });

        if (!session) {
            return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
        }

        // Mark session as used
        await prisma.otpSession.update({
            where: { id: session.id },
            data: { used: true },
        });

        const patient = await prisma.patient.findUnique({ where: { phone } });
        if (!patient) {
            return res.status(404).json({ success: false, error: 'Register first' });
        }

        const token = jwt.sign(
            { id: patient.id, phone: patient.phone, role: 'patient' },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({ success: true, data: { patient, token } });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/auth/login-staff:
 *   post:
 *     summary: Staff login (doctor/admin)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [phone, password]
 *             properties:
 *               phone: { type: string }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Login successful
 */
router.post('/login-staff', async (req, res, next) => {
    try {
        const { phone, password } = req.body;

        const staff = await prisma.staff.findUnique({ where: { phone } });
        if (!staff) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const valid = await bcryptjs.compare(password, staff.password);
        if (!valid) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            {
                id: staff.id,
                phone: staff.phone,
                role: staff.role,
                hospitalId: staff.hospitalId,
                doctorId: staff.doctorId,
            },
            process.env.JWT_SECRET,
            { expiresIn: '12h' }
        );

        res.json({
            success: true,
            data: {
                token,
                staff: {
                    id: staff.id,
                    name: staff.name,
                    role: staff.role,
                    hospitalId: staff.hospitalId,
                    doctorId: staff.doctorId,
                },
            },
        });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/auth/refresh:
 *   post:
 *     summary: Refresh JWT token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refresh_token: { type: string }
 *     responses:
 *       200:
 *         description: New token returned
 */
router.post('/refresh', async (req, res, next) => {
    try {
        const { refresh_token } = req.body;
        if (!refresh_token) {
            return res.status(400).json({ success: false, error: 'Token required' });
        }

        const decoded = jwt.verify(refresh_token, process.env.JWT_SECRET);
        const newToken = jwt.sign(
            { id: decoded.id, phone: decoded.phone, role: decoded.role, hospitalId: decoded.hospitalId, doctorId: decoded.doctorId },
            process.env.JWT_SECRET,
            { expiresIn: decoded.role === 'patient' ? '7d' : '12h' }
        );

        res.json({ success: true, data: { token: newToken } });
    } catch (err) {
        res.status(401).json({ success: false, error: 'Invalid token' });
    }
});

/**
 * @swagger
 * /api/v1/auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile
 */
router.get('/me', requireAuth, async (req, res, next) => {
    try {
        if (req.user.role === 'patient') {
            const patient = await prisma.patient.findUnique({ where: { id: req.user.id } });
            return res.json({ success: true, data: { user: patient, role: 'patient' } });
        }

        const staff = await prisma.staff.findUnique({ where: { id: req.user.id } });
        if (staff) {
            const { password, ...staffData } = staff;
            return res.json({ success: true, data: { user: staffData, role: staff.role } });
        }

        res.status(404).json({ success: false, error: 'User not found' });
    } catch (err) {
        next(err);
    }
});

export default router;
