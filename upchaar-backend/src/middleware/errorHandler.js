// middleware/errorHandler.js — Global error handler
export function errorHandler(err, req, res, _next) {
    console.error('❌ Error:', err.message);
    console.error(err.stack);

    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        error: err.message || 'Internal server error',
    });
}
