// routes/ehr.js — Electronic Health Records endpoints
import { Router } from 'express';
import prisma from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * @swagger
 * /api/v1/ehr/{patient_id}:
 *   get:
 *     summary: Get EHR documents grouped by type
 *     tags: [EHR]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: patient_id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: EHR documents
 */
router.get('/:patient_id', requireAuth, async (req, res, next) => {
    try {
        const docs = await prisma.ehrDocument.findMany({
            where: { patientId: req.params.patient_id },
            orderBy: { uploadedAt: 'desc' },
        });

        // Group by docType
        const grouped = {};
        for (const doc of docs) {
            if (!grouped[doc.docType]) grouped[doc.docType] = [];
            grouped[doc.docType].push(doc);
        }

        res.json({ success: true, data: grouped });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/ehr/upload:
 *   post:
 *     summary: Upload EHR document
 *     tags: [EHR]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patient_id, doc_type, filename, storage_url]
 *             properties:
 *               patient_id: { type: string }
 *               visit_id: { type: string }
 *               doc_type: { type: string }
 *               filename: { type: string }
 *               storage_url: { type: string }
 *     responses:
 *       200:
 *         description: Document uploaded
 */
router.post('/upload', requireAuth, async (req, res, next) => {
    try {
        const { patient_id, visit_id, doc_type, filename, storage_url } = req.body;
        const doc = await prisma.ehrDocument.create({
            data: {
                patientId: patient_id,
                visitId: visit_id || null,
                docType: doc_type,
                filename,
                storageUrl: storage_url,
            },
        });
        res.json({ success: true, data: doc });
    } catch (err) {
        next(err);
    }
});

/**
 * @swagger
 * /api/v1/ehr/{patient_id}/{doc_id}:
 *   get:
 *     summary: Get single EHR document
 *     tags: [EHR]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: patient_id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: doc_id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Document details
 */
router.get('/:patient_id/:doc_id', requireAuth, async (req, res, next) => {
    try {
        const doc = await prisma.ehrDocument.findUnique({
            where: { id: req.params.doc_id },
        });
        if (!doc || doc.patientId !== req.params.patient_id) {
            return res.status(404).json({ success: false, error: 'Document not found' });
        }
        res.json({ success: true, data: doc });
    } catch (err) {
        next(err);
    }
});

export default router;
