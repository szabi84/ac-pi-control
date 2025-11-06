import { Request, Response } from 'express';
import { ConfigService } from '../services/ConfigService';

const configService = new ConfigService();

export async function getConfig(req: Request, res: Response) {
	try {
		const cfg = await configService.get();
		res.json(cfg);
	} catch (e) {
		res.status(500).json({ error: 'Failed to get config' });
	}
}

export async function updateConfig(req: Request, res: Response) {
	try {
		const cfg = await configService.update(req.body || {});
		res.json(cfg);
	} catch (e) {
		res.status(400).json({ error: 'Failed to update config', details: String(e) });
	}
}
