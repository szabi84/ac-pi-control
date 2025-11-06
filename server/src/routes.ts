import { Router } from 'express';
import { getConfig, updateConfig } from './controllers/config.controller';
import { createStatusController } from './controllers/status.controller';
import { createOverrideController } from './controllers/override.controller';
import { HVACStateMachine } from './services/HVACStateMachine';
import { TemperatureService } from './services/TemperatureService';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import path from 'path';

export function createRoutes(machine: HVACStateMachine, temps: TemperatureService) {
	const router = Router();

	// Swagger/OpenAPI generation from JSDoc blocks (supports both TS and JS builds)
	const swaggerOptions = {
		definition: {
			openapi: '3.0.0',
			info: {
				title: 'Air Condition PI Control API',
				version: '2.0.0',
				description: 'API for monitoring and controlling the HVAC state machine.'
			}
		},
		apis: [
			// When running compiled code (dist)
			path.resolve(__dirname, './routes.js'),
			path.resolve(__dirname, './controllers/*.js'),
			// When running via ts-node in dev
			path.resolve(__dirname, './routes.ts'),
			path.resolve(__dirname, './controllers/*.ts'),
		]
	};
	const swaggerSpec = swaggerJsdoc(swaggerOptions);

	// Serve the generated OpenAPI spec and Swagger UI
	router.get('/api/openapi.json', (_req, res) => res.json(swaggerSpec));
	const swaggerSetupHandler = swaggerUi.setup(swaggerSpec) as unknown as import('express').RequestHandler;
	router.use(
		'/api/docs',
		swaggerUi.serve as unknown as import('express').RequestHandler[],
		swaggerSetupHandler
	);

	/**
	 * @swagger
 * components:
 *   schemas:
 *     Config:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         expectedTemp:
 *           type: number
 *           description: Celsius
 *           example: 22
 *         hysteresis:
 *           type: number
 *           description: Celsius
 *           example: 0.5
 *         cooldownSeconds:
 *           type: integer
 *           example: 600
 *         openWindowDurationSeconds:
 *           type: integer
 *           example: 900
 *         openWindowDropC:
 *           type: number
 *           example: 1.5
 *         openWindowDropSeconds:
 *           type: integer
 *           example: 120
 *         createdAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *     StatusReport:
 *       type: object
 *       properties:
 *         state:
 *           type: string
 *           enum: [Idle, Heating, CoolingDown, OpenWindow]
 *         currentTemperature:
 *           type: number
 *           nullable: true
 *         lastAction:
 *           type: string
 *           nullable: true
 *         cooldownUntil:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         openWindowUntil:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         manualOverrideUntil:
 *           type: string
 *           format: date-time
 *           nullable: true
 *         expectedTemp:
 *           type: number
 *         hysteresis:
 *           type: number
 *     OverrideRequest:
 *       type: object
 *       required: [mode]
 *       properties:
 *         mode:
 *           type: string
 *           enum: [on, off]
 *         durationSeconds:
 *           type: integer
 *           description: Defaults to 900 seconds if omitted
 *           example: 900
 *     OverrideResponse:
 *       type: object
 *       properties:
 *         ok:
 *           type: boolean
 *           example: true
 *         until:
 *           type: string
 *           format: date-time
 *           nullable: true
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         error:
 *           type: string
 *         details:
 *           type: string
 *           nullable: true
	 * /api/config:
	 *   get:
	 *     summary: Get configuration
	 *     responses:
	 *       200:
	 *         description: OK
	 *         content:
	 *           application/json:
	 *             schema:
	 *               $ref: '#/components/schemas/Config'
	 *       500:
	 *         description: Server error
	 */
	router.get('/api/config', getConfig);
	/**
	 * @swagger
	 * /api/config:
	 *   post:
	 *     summary: Update configuration
	 *     requestBody:
	 *       required: true
	 *       content:
	 *         application/json:
	 *           schema:
	 *             $ref: '#/components/schemas/Config'
	 *     responses:
	 *       200:
	 *         description: Updated configuration
	 *         content:
	 *           application/json:
	 *             schema:
	 *               $ref: '#/components/schemas/Config'
	 *       400:
	 *         description: Bad request
	 */
	router.post('/api/config', updateConfig);

	/**
	 * @swagger
	 * /api/status:
	 *   get:
	 *     summary: Get current HVAC status
	 *     responses:
	 *       200:
	 *         description: OK
	 *         content:
	 *           application/json:
	 *             schema:
	 *               $ref: '#/components/schemas/StatusReport'
	 *       500:
	 *         description: Server error
	 */
	router.get('/api/status', createStatusController(machine, temps));
	/**
	 * @swagger
	 * /api/override:
	 *   post:
	 *     summary: Set manual override for the AC
	 *     requestBody:
	 *       required: true
	 *       content:
	 *         application/json:
	 *           schema:
	 *             $ref: '#/components/schemas/OverrideRequest'
	 *     responses:
	 *       200:
	 *         description: OK
	 *         content:
	 *           application/json:
	 *             schema:
	 *               $ref: '#/components/schemas/OverrideResponse'
	 *       400:
	 *         description: Bad request
	 */
	router.post('/api/override', createOverrideController(machine));

	return router;
}
