export enum HVACState {
	Idle = 'Idle',
	Heating = 'Heating',
	CoolingDown = 'CoolingDown',
	OpenWindow = 'OpenWindow',
}

export interface ConfigAttributes {
	id: number;
	expectedTemp: number; // Celsius
	hysteresis: number; // Celsius
	cooldownSeconds: number; // Seconds
	openWindowDurationSeconds: number; // Seconds AC disabled after detection
	openWindowDropC: number; // Drop threshold in Celsius
	openWindowDropSeconds: number; // Time window to detect drop
    quietMode: QuietMode; // Gree quiet mode setting
	createdAt?: Date;
	updatedAt?: Date;
}

export interface LogAttributes {
	id?: number;
	timestamp: Date;
	state: HVACState;
	temperature: number | null;
	action: string; // e.g., 'AC_ON', 'AC_OFF', 'OPEN_WINDOW', etc.
	createdAt?: Date;
	updatedAt?: Date;
}

export interface StatusReport {
	state: HVACState;
	currentTemperature: number | null;
	lastAction: string | null;
	cooldownUntil: Date | null;
	openWindowUntil: Date | null;
	manualOverrideUntil: Date | null;
	expectedTemp: number;
	hysteresis: number;
}

export type QuietMode = 'off' | 'mode1' | 'mode2' | 'mode3';
