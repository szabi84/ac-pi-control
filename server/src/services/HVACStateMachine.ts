import { HVACState } from '../types';
import { Config } from '../models/config.model';
import { TemperatureService } from './TemperatureService';
import { ACService } from './ACService';
import { LoggerService } from './LoggerService';

interface OverrideState { mode: 'on' | 'off'; until: Date }

export class HVACStateMachine {
	public state: HVACState = HVACState.Idle;
	public cooldownUntil: Date | null = null;
	public openWindowUntil: Date | null = null;
	public manualOverride: OverrideState | null = null;

	private lastAction: string | null = null;

	constructor(
		private readonly temps: TemperatureService,
		private readonly ac: ACService,
		private readonly logger: LoggerService,
	) { }

	public getLastAction(): string | null { return this.lastAction; }

	private isCooldownActive(now: Date): boolean { return !!(this.cooldownUntil && now < this.cooldownUntil); }
	private isOpenWindowActive(now: Date): boolean { return !!(this.openWindowUntil && now < this.openWindowUntil); }
	private isOverrideActive(now: Date): boolean { return !!(this.manualOverride && now < this.manualOverride.until); }

	public clearExpiredTimers(now: Date): void {
		if (this.cooldownUntil && now >= this.cooldownUntil) this.cooldownUntil = null;
		if (this.openWindowUntil && now >= this.openWindowUntil) this.openWindowUntil = null;
		if (this.manualOverride && now >= this.manualOverride.until) this.manualOverride = null;
	}

	private detectOpenWindow(cfg: Config, now: Date): boolean {
		const history = this.temps.getHistory();
		if (history.length < 2) return false;
		const windowMs = cfg.openWindowDropSeconds * 1000;
		const threshold = cfg.openWindowDropC;
		const recent = history.filter(h => now.getTime() - h.timestamp.getTime() <= windowMs && !Number.isNaN(h.value));
		if (recent.length < 2) return false;
		const startVal = recent[0].value;
		const minVal = recent.reduce((acc, s) => Math.min(acc, s.value), startVal);
		const drop = startVal - minVal;
		return drop >= threshold;
	}

	public async apply(temp: number | null, cfg: Config): Promise<void> {
		const now = new Date();
		this.clearExpiredTimers(now);

		// Detect open window if not already active
		if (!this.isOpenWindowActive(now) && this.detectOpenWindow(cfg, now)) {
			this.openWindowUntil = new Date(now.getTime() + cfg.openWindowDurationSeconds * 1000);
			this.state = HVACState.OpenWindow;
			this.lastAction = 'OPEN_WINDOW_DETECTED';
			await this.logger.log(this.state, temp, 'OPEN_WINDOW_DETECTED');
		}

		// Manual override dominates
		if (this.isOverrideActive(now)) {
			if (this.manualOverride!.mode === 'on') {
				if (!this.ac.getIsOn()) {
					await this.ac.setPowerTempQuiet(true, Math.min(cfg.expectedTemp + 4, 28), cfg.quietMode);
					await this.logger.log(this.state, temp, 'OVERRIDE_AC_ON');
				}
				this.state = HVACState.Heating;
				this.lastAction = 'OVERRIDE_AC_ON';
			} else {
				if (this.ac.getIsOn()) {
					await this.ac.turnOff();
					await this.logger.log(this.state, temp, 'OVERRIDE_AC_OFF');
					this.cooldownUntil = new Date(now.getTime() + cfg.cooldownSeconds * 1000);
				}
				this.state = HVACState.Idle;
				this.lastAction = 'OVERRIDE_AC_OFF';
			}
			return;
		}

		// Open window or cooldown prevents starting
		const preventStart = this.isOpenWindowActive(now) || this.isCooldownActive(now);

		if (temp == null || Number.isNaN(temp)) {
			// No reading: do nothing but keep state
			await this.logger.log(this.state, temp, 'TEMP_READ_FAIL');
			return;
		}

		const onThreshold = cfg.expectedTemp - cfg.hysteresis;
		const offThreshold = cfg.expectedTemp + cfg.hysteresis;

		if (this.ac.getIsOn()) {
			// Consider turning off
			if (temp >= offThreshold) {
				await this.ac.turnOff();
				this.state = HVACState.CoolingDown;
				this.cooldownUntil = new Date(now.getTime() + cfg.cooldownSeconds * 1000);
				this.lastAction = 'AC_OFF';
				await this.logger.log(this.state, temp, 'AC_OFF');
			} else {
				this.state = HVACState.Heating;
			}
			return;
		}

		// AC currently off
		if (!preventStart && temp <= onThreshold) {
			await this.ac.setPowerTempQuiet(true, Math.min(cfg.expectedTemp + 4, 28), cfg.quietMode);
			this.state = HVACState.Heating;
			this.lastAction = 'AC_ON';
			await this.logger.log(this.state, temp, 'AC_ON');
		} else {
			this.state = this.isOpenWindowActive(now) ? HVACState.OpenWindow : (this.isCooldownActive(now) ? HVACState.CoolingDown : HVACState.Idle);
		}
	}

	public setManualOverride(mode: 'on' | 'off', durationSeconds: number): void {
		const until = new Date(Date.now() + durationSeconds * 1000);
		this.manualOverride = { mode, until };
	}
}
