import { promisify } from 'util';
import { Config } from '../models/config.model';

type TempSample = { timestamp: Date; value: number };

export class TemperatureService {
	private useMock: boolean;
	private sensorId: string | null;
	private history: TempSample[] = [];
	private historyMaxLength = 600; // keep ~150 minutes if sampled every 15s

	constructor() {
		this.useMock = process.env.MOCK_DEVICES === '1' || process.env.MOCK_DEVICES === 'true';
		this.sensorId = process.env.SENSOR_ID || null;
	}

	public getHistory(): TempSample[] {
		return this.history.slice();
	}

	private async readSensor(): Promise<number | null> {
		if (this.useMock) {
			const base = Number(process.env.MOCK_TEMP_BASE || 20);
			const swing = Number(process.env.MOCK_TEMP_SWING || 1.5);
			const noise = (Math.random() - 0.5) * 0.2;
			return base + (Math.sin(Date.now() / 600000) * swing) + noise;
		}
		try {
			// Lazy import to avoid requiring module on non-RPi dev env
			// eslint-disable-next-line @typescript-eslint/no-var-requires
			const ds18b20 = require('ds18b20-raspi');
			const sensors: string[] = ds18b20.list();
			const id = this.sensorId || sensors[0];
			if (!id) return null;
			const tempC: number = ds18b20.readSimpleC(id);
			return tempC;
		} catch (err) {
			return null;
		}
	}

	public async readAndRecord(): Promise<number | null> {
		const value = await this.readSensor();
		const sample = { timestamp: new Date(), value: value ?? NaN };
		this.history.push(sample);
		if (this.history.length > this.historyMaxLength) this.history.shift();
		return value;
	}
}
