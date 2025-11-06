import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from './index';
import { ConfigAttributes } from '../types';

interface ConfigCreationAttributes extends Optional<ConfigAttributes, 'id'> {}

export class Config extends Model<ConfigAttributes, ConfigCreationAttributes> implements ConfigAttributes {
	public id!: number;
	public expectedTemp!: number;
	public hysteresis!: number;
	public cooldownSeconds!: number;
	public openWindowDurationSeconds!: number;
	public openWindowDropC!: number;
	public openWindowDropSeconds!: number;
    public quietMode!: ConfigAttributes['quietMode'];
	public readonly createdAt!: Date;
	public readonly updatedAt!: Date;
}

Config.init(
	{
		id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
		expectedTemp: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 21.0 },
		hysteresis: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0.5 },
		cooldownSeconds: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 300 }, // 5 min
		openWindowDurationSeconds: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1200 }, // 20 min
		openWindowDropC: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 2.0 },
		openWindowDropSeconds: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 120 },
        quietMode: { type: DataTypes.STRING, allowNull: false, defaultValue: 'mode2' },
	},
	{
		sequelize,
		tableName: 'configs',
		modelName: 'Config',
	}
);

export async function ensureDefaultConfig(): Promise<Config> {
	const existing = await Config.findByPk(1);
	if (existing) return existing;
	return await Config.create({
		id: 1,
		expectedTemp: 21.0,
		hysteresis: 0.5,
		cooldownSeconds: 300,
		openWindowDurationSeconds: 1200,
		openWindowDropC: 2.0,
		openWindowDropSeconds: 120,
        quietMode: 'mode2',
	});
}
