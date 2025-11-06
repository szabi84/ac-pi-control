import { Request, Response } from 'express';
import { HVACStateMachine } from '../services/HVACStateMachine';
import { TemperatureService } from '../services/TemperatureService';
import { ConfigService } from '../services/ConfigService';

export function createStatusController(machine: HVACStateMachine, temps: TemperatureService) {
	const configService = new ConfigService();
	return async function getStatus(req: Request, res: Response) {
		try {
			const cfg = await configService.get();
			const history = temps.getHistory();
			const latest = history.length ? history[history.length - 1].value : null;
			res.json({
				state: machine.state,
				currentTemperature: Number.isNaN(latest) ? null : latest,
				lastAction: machine.getLastAction(),
				cooldownUntil: machine.cooldownUntil,
				openWindowUntil: machine.openWindowUntil,
				manualOverrideUntil: machine.manualOverride?.until ?? null,
				expectedTemp: cfg.expectedTemp,
				hysteresis: cfg.hysteresis,
			});
		} catch (e) {
			res.status(500).json({ error: 'Failed to get status' });
		}
	};
}
