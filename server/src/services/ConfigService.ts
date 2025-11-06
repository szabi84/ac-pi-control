import { Config, ensureDefaultConfig } from '../models/config.model';

export class ConfigService {
	public async get(): Promise<Config> {
		await ensureDefaultConfig();
		const cfg = await Config.findByPk(1);
		if (!cfg) throw new Error('Config not found');
		return cfg;
	}

	public async update(partial: Partial<Config>): Promise<Config> {
		const cfg = await this.get();
		Object.assign(cfg, partial);
		await cfg.save();
		return cfg;
	}
}
