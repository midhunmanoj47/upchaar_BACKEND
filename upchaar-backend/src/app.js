// app.js — Express application setup
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { setupSwagger } from './swagger/swagger.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRouter from './routes/auth.js';
import hospitalsRouter from './routes/hospitals.js';
import departmentsRouter from './routes/departments.js';
import doctorsRouter from './routes/doctors.js';
import visitsRouter from './routes/visits.js';
import queueRouter from './routes/queue.js';
import prescriptionsRouter from './routes/prescriptions.js';
import adminRouter from './routes/admin.js';
import bloodBankRouter from './routes/bloodbank.js';
import ehrRouter from './routes/ehr.js';

const app = express();

// Middleware
app.use(cors());
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

// API Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/hospitals', hospitalsRouter);
app.use('/api/v1/departments', departmentsRouter);
app.use('/api/v1/doctors', doctorsRouter);
app.use('/api/v1/visits', visitsRouter);
app.use('/api/v1/queue', queueRouter);
app.use('/api/v1/prescriptions', prescriptionsRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/blood-bank', bloodBankRouter);
app.use('/api/v1/ehr', ehrRouter);

// Note: /appointments is mounted under visits router
app.use('/api/v1', visitsRouter);

// Swagger at /api/v1/docs
setupSwagger(app);

// Error handler
app.use(errorHandler);

export default app;
