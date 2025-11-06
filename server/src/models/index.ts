import path from 'path';
import fs from 'fs';
import { Sequelize } from 'sequelize';

const databaseFilePath = process.env.DB_PATH || path.resolve(__dirname, '../../data/db.sqlite');
const databaseDir = path.dirname(databaseFilePath);

if (!fs.existsSync(databaseDir)) {
	fs.mkdirSync(databaseDir, { recursive: true });
}

export const sequelize = new Sequelize({
	dialect: 'sqlite',
	storage: databaseFilePath,
	logging: false,
});

export async function connectDatabase(): Promise<void> {
	try {
		await sequelize.authenticate();
		// eslint-disable-next-line no-console
		console.log('Database connection established');
	} catch (error) {
		// eslint-disable-next-line no-console
		console.error('Unable to connect to the database:', error);
		throw error;
	}
}
