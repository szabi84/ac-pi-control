import { Log } from '../models/log.model';
import { HVACState } from '../types';

export class LoggerService {
	public async log(state: HVACState, temperature: number | null, action: string): Promise<void> {
		await Log.create({ timestamp: new Date(), state, temperature, action });
	}
}
