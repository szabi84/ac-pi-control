import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from './index';
import { LogAttributes, HVACState } from '../types';

interface LogCreationAttributes extends Optional<LogAttributes, 'id'> {}

export class Log extends Model<LogAttributes, LogCreationAttributes> implements LogAttributes {
	public id!: number;
	public timestamp!: Date;
	public state!: HVACState;
	public temperature!: number | null;
	public action!: string;
	public readonly createdAt!: Date;
	public readonly updatedAt!: Date;
}

Log.init(
	{
		id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
		timestamp: { type: DataTypes.DATE, allowNull: false },
		state: { type: DataTypes.STRING, allowNull: false },
		temperature: { type: DataTypes.FLOAT, allowNull: true },
		action: { type: DataTypes.STRING, allowNull: false },
	},
	{
		sequelize,
		tableName: 'logs',
		modelName: 'Log',
	}
);
