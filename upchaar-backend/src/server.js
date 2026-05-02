// server.js — HTTP server + Socket.io
import 'dotenv/config';
import { createServer } from 'http';
import app from './app.js';
import { initSocket } from './lib/socket.js';

const PORT = process.env.PORT || 3000;

const httpServer = createServer(app);

// Attach Socket.io to HTTP server
const io = initSocket(httpServer);

httpServer.listen(PORT, () => {
    console.log(`\n🏥 UPCHAAR API Server running on http://localhost:${PORT}`);
    console.log(`📚 Swagger Docs: http://localhost:${PORT}/api/v1/docs`);
    console.log(`🔌 Socket.io ready`);
    console.log(`\n--- Server started at ${new Date().toISOString()} ---\n`);
});
