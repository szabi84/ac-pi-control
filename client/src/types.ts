export type QuietMode = 'off' | 'mode1' | 'mode2' | 'mode3';

export interface Config {
	id: number;
	expectedTemp: number;
	hysteresis: number;
	cooldownSeconds: number;
	openWindowDurationSeconds: number;
	openWindowDropC: number;
	openWindowDropSeconds: number;
	quietMode: QuietMode;
	createdAt?: string | null;
	updatedAt?: string | null;
}

export type HVACState = 'Idle' | 'Heating' | 'CoolingDown' | 'OpenWindow';

export interface StatusReport {
	state: HVACState;
	currentTemperature: number | null;
	lastAction: string | null;
	cooldownUntil: string | null;
	openWindowUntil: string | null;
	manualOverrideUntil: string | null;
	expectedTemp: number;
	hysteresis: number;
}
