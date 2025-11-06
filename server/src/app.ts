import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createRoutes } from './routes';
import { TemperatureService } from './services/TemperatureService';
import { ACService } from './services/ACService';
import { LoggerService } from './services/LoggerService';
import { HVACStateMachine } from './services/HVACStateMachine';
import path from 'path';
import fs from 'fs';

dotenv.config();

export function createApp() {
	const app = express();
	app.use(cors());
	app.use(express.json());

	const temps = new TemperatureService();
	const ac = new ACService();
	const logger = new LoggerService();
	const machine = new HVACStateMachine(temps, ac, logger);

	app.use(createRoutes(machine, temps));

	// Serve client build in production if available
	try {
		const candidates = [
			// When running compiled code (dist)
			path.resolve(__dirname, '../../client/dist'),
			path.resolve(__dirname, '../client/dist'),
			// When running via ts-node in dev from server/
			path.resolve(process.cwd(), '../client/dist'),
			path.resolve(process.cwd(), 'client/dist'),
			// Explicit override
			process.env.CLIENT_DIST_DIR ? path.resolve(process.env.CLIENT_DIST_DIR) : ''
		].filter(Boolean) as string[];
		const clientDist = candidates.find(p => fs.existsSync(p));
		if (clientDist) {
			app.use(express.static(clientDist));
			app.get('*', (req, res) => {
				if (req.path.startsWith('/api')) return res.status(404).end();
				res.sendFile(path.join(clientDist, 'index.html'));
			});
		}
	} catch {}

	return { app, temps, ac, logger, machine };
}
