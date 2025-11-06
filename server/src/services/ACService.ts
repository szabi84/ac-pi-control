export type ACCommand = 'AC_ON' | 'AC_OFF' | 'SET_TEMP';

export class ACService {
	private useMock: boolean;
	private lastAction: string | null = null;
	private isOn: boolean = false;
	private targetTemp: number | null = null;
	private client: any | null = null;

	constructor() {
		this.useMock = process.env.MOCK_DEVICES === '1' || process.env.MOCK_DEVICES === 'true';
	}

	private async ensureClient(): Promise<void> {
		if (this.useMock || this.client) return;
		try {
			// eslint-disable-next-line @typescript-eslint/no-var-requires
			const Gree = require('gree-hvac-client');
			const host = process.env.GREE_HOST; // recommended to set
			if (!host) {
				throw new Error('GREE_HOST is not set in the environment variables');
			}
			this.client = new Gree.Client({ host });
			this.client.on('connect', (client: any) => {
				console.log('connected to', client.getDeviceId());
			});
			this.client.on('disconnect', (client: any) => {
				console.log('disconnect', client);
			});
			this.client.on('no_response', (client: any) => {
				console.log('no_response', client);
			});
			this.client.on('update', (updatedProperties: any, properties: any, client: any) => {
				console.log('updatedProperties', updatedProperties);
				console.log('properties', properties);
				console.log('client', client);
			});
			this.client.on('success', (updatedProperties: any, properties: any, client: any) => {
				console.log('success', updatedProperties);
				console.log('properties', properties);
				console.log('client', client);
			});

			this.client.connect();
		} catch (e) {
			this.useMock = true;
		}
	}

	public getLastAction(): string | null { return this.lastAction; }
	public getIsOn(): boolean { return this.isOn; }

	public async turnOn(): Promise<void> {
		await this.ensureClient();
		if (this.useMock) {
			this.isOn = true;
			this.lastAction = 'AC_ON';
			return;
		}
		// eslint-disable-next-line @typescript-eslint/no-var-requires
		const Gree = require('gree-hvac-client');
		const properties: Record<string, string> = {};
		properties[Gree.PROPERTY.power] = Gree.VALUE.power.on;
		this.client.setProperties(properties);
		this.isOn = true;
		this.lastAction = 'AC_ON';
	}

	public async turnOff(): Promise<void> {
		await this.ensureClient();
		if (this.useMock) {
			this.isOn = false;
			this.lastAction = 'AC_OFF';
			return;
		}
		// eslint-disable-next-line @typescript-eslint/no-var-requires
		const Gree = require('gree-hvac-client');
		const properties: Record<string, string> = {};
		properties[Gree.PROPERTY.power] = Gree.VALUE.power.off;
		this.client.setProperties(properties);
		this.isOn = false;
		this.lastAction = 'AC_OFF';
	}

	public async setTemperature(tempC: number): Promise<void> {
		await this.ensureClient();
		if (this.useMock) {
			this.targetTemp = tempC;
			this.lastAction = `SET_TEMP:${tempC}`;
			return;
		}
		// eslint-disable-next-line @typescript-eslint/no-var-requires
		const Gree = require('gree-hvac-client');
		const properties: Record<string, string | number> = {};
		properties[Gree.PROPERTY.temperatureUnit] = Gree.VALUE.temperatureUnit.celsius;
		properties[Gree.PROPERTY.temperature] = tempC;
		this.client.setProperties(properties);
		this.targetTemp = tempC;
		this.lastAction = `SET_TEMP:${tempC}`;
	}

	public async setPowerTempQuiet(powerOn: boolean, tempC: number, quietMode: 'off' | 'mode1' | 'mode2' | 'mode3'): Promise<void> {
		await this.ensureClient();
		if (this.useMock) {
			this.isOn = powerOn;
			this.targetTemp = tempC;
			this.lastAction = powerOn ? `AC_ON_SET_TEMP:${tempC}:QUIET:${quietMode}` : 'AC_OFF';
			return;
		}
		// eslint-disable-next-line @typescript-eslint/no-var-requires
		const Gree = require('gree-hvac-client');
		const properties: Record<string, string | number> = {};
		properties[Gree.PROPERTY.power] = powerOn ? Gree.VALUE.power.on : Gree.VALUE.power.off;
		properties[Gree.PROPERTY.temperatureUnit] = Gree.VALUE.temperatureUnit.celsius;
		properties[Gree.PROPERTY.temperature] = tempC;
		properties[Gree.PROPERTY.quiet] = Gree.VALUE.quiet[quietMode];
		this.client.setProperties(properties);
		this.isOn = powerOn;
		this.targetTemp = tempC;
		this.lastAction = powerOn ? 'AC_ON' : 'AC_OFF';
	}
}
