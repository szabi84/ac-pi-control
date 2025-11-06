import { Request, Response } from 'express';
import { HVACStateMachine } from '../services/HVACStateMachine';

export function createOverrideController(machine: HVACStateMachine) {
	return async function override(req: Request, res: Response) {
		try {
			const { mode, durationSeconds } = req.body || {};
			if (mode !== 'on' && mode !== 'off') return res.status(400).json({ error: 'mode must be on|off' });
			const dur = Number(durationSeconds ?? 900);
			if (!Number.isFinite(dur) || dur <= 0) return res.status(400).json({ error: 'durationSeconds must be > 0' });
			machine.setManualOverride(mode, dur);
			res.json({ ok: true, until: machine.manualOverride?.until ?? null });
		} catch (e) {
			res.status(400).json({ error: 'Failed to set override' });
		}
	};
}
