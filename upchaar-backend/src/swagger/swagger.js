// swagger/swagger.js — Swagger/OpenAPI auto-generated docs
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'UPCHAAR API',
            version: '1.0.0',
            description: 'Patient-centred mobile health backend for Indian government hospitals',
        },
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                },
            },
        },
        servers: [
            { url: 'http://localhost:3000', description: 'Development' },
        ],
    },
    apis: ['./src/routes/*.js'],
};

export function setupSwagger(app) {
    const spec = swaggerJsdoc(options);
    app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(spec, {
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'UPCHAAR API Docs',
    }));
    // Serve raw JSON spec
    app.get('/api/v1/docs.json', (req, res) => res.json(spec));
}
