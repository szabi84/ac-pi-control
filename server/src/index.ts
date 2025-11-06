import { createApp } from './app';
import { connectDatabase, sequelize } from './models/index';
import { ensureDefaultConfig } from './models/config.model';
import { ConfigService } from './services/ConfigService';

const PORT = Number(process.env.PORT || 3000);
const SAMPLE_INTERVAL_MS = Number(process.env.SAMPLE_INTERVAL_MS || 15000);

async function main() {
	const { app, temps, machine } = createApp();

	await connectDatabase();
	// Ensure models are imported so Sequelize is aware
	await import('./models/config.model');
	await import('./models/log.model');
    // Clean up any leftover temp tables from prior failed SQLite alter attempts
    try {
        const qi = sequelize.getQueryInterface();
        // Drop if exists; ignore if not present
        // @ts-ignore - method exists at runtime
        await qi.dropTable('configs_backup');
    } catch {}
    await sequelize.sync({ alter: true });
	await ensureDefaultConfig();

	app.listen(PORT, () => {
		// eslint-disable-next-line no-console
		console.log(`Server listening on port ${PORT}`);
	});

	const configService = new ConfigService();

	async function tick() {
		try {
			const cfg = await configService.get();
			const temp = await temps.readAndRecord();
			await machine.apply(temp, cfg);

			// log status
			const now = new Date();
			const secondsUntil = (d: Date | null): string => {
				if (!d) return '-';
				const s = Math.max(0, Math.round((d.getTime() - now.getTime()) / 1000));
				return `${s}s`;
			};
			const tempStr = typeof temp === 'number' && Number.isFinite(temp) ? temp.toFixed(2) : 'N/A';
			const overrideStr = machine.manualOverride
				? `${machine.manualOverride.mode}->${secondsUntil(machine.manualOverride.until)}`
				: '-';
			const fields = [
				`T=${tempStr}°C`,
				`State=${machine.state}`,
				`Last=${machine.getLastAction() ?? '-'}`,
				`Cooldown=${secondsUntil(machine.cooldownUntil)}`,
				`OpenWin=${secondsUntil(machine.openWindowUntil)}`,
				`Override=${overrideStr}`,
				`Cfg: target=${cfg.expectedTemp}°C±${cfg.hysteresis}`,
				`cd=${cfg.cooldownSeconds}s`,
				`ow=${cfg.openWindowDurationSeconds}s`,
				`drop=${cfg.openWindowDropC}C/${cfg.openWindowDropSeconds}s`,
				`quiet=${cfg.quietMode}`,
			];
			console.log(`[${now.toISOString()}] ${fields.join(' | ')}`);
		} catch (e) {
			// eslint-disable-next-line no-console
			console.error('tick error', e);
		}
	}

	// run immediately then on interval
	await tick();
	const interval = setInterval(tick, SAMPLE_INTERVAL_MS);

	const shutdown = () => {
		clearInterval(interval);
		process.exit(0);
	};
	process.on('SIGINT', shutdown);
	process.on('SIGTERM', shutdown);
}

main().catch(err => {
	// eslint-disable-next-line no-console
	console.error(err);
	process.exit(1);
});
