// lib/socket.js — Socket.io instance + event handlers
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io;

export function initSocket(httpServer) {
    io = new Server(httpServer, {
        cors: { origin: '*' },
    });

    // JWT authentication middleware for Socket.io
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) {
            // Allow unauthenticated connections for demo flexibility
            socket.user = null;
            return next();
        }
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.user = decoded;
            next();
        } catch {
            // Allow connection but without user context
            socket.user = null;
            next();
        }
    });

    io.on('connection', (socket) => {
        console.log(`🔌 Socket connected: ${socket.id}`);

        // Patient joins their own room
        socket.on('join:patient', ({ patientId }) => {
            socket.join(`patient:${patientId}`);
            console.log(`👤 Patient ${patientId} joined room`);
        });

        // Staff joins department room to receive queue updates
        socket.on('join:department', ({ departmentId }) => {
            socket.join(`dept:${departmentId}`);
            console.log(`🏥 Joined dept room: ${departmentId}`);
        });

        // Staff joins hospital room
        socket.on('join:hospital', ({ hospitalId }) => {
            socket.join(`hospital:${hospitalId}`);
            console.log(`🏥 Joined hospital room: ${hospitalId}`);
        });

        socket.on('disconnect', () => {
            console.log(`🔌 Socket disconnected: ${socket.id}`);
        });
    });

    return io;
}

export function getIO() {
    if (!io) throw new Error('Socket.io not initialized');
    return io;
}
