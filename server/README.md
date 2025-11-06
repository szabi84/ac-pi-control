# Air Condition Pi Controller v2 - Server

Node.js + Express + Sequelize (SQLite) state machine controller for heating via Gree HVAC, reading room temperature from DS18B20 on Raspberry Pi.

## Requirements
- Node.js >= 18
- Raspberry Pi (for real sensors) or run with mocks on any machine

## Setup
```bash
cd server
npm install
cp .env.example .env # edit as needed
npm run dev
```

## Scripts
- `npm run dev`: Start with ts-node-dev
- `npm run build`: Compile TypeScript to `dist/`
- `npm start`: Run compiled app

## Environment
- `PORT` (default 3000)
- `DB_PATH` (default `./data/db.sqlite`)
- `SAMPLE_INTERVAL_MS` (default 15000)
- `MOCK_DEVICES` set to `1` to use mock DS18B20 and HVAC
- `MOCK_TEMP_BASE`, `MOCK_TEMP_SWING` control mock temps
- `SENSOR_ID` DS18B20 id (optional)
- `GREE_HOST` IP/host of Gree HVAC (required in production)

## API
- `GET /api/config` → current configuration
- `POST /api/config` → update config fields. Example body:
```json
{ "expectedTemp": 21.5, "hysteresis": 0.5, "cooldownSeconds": 300,
  "openWindowDurationSeconds": 1200, "openWindowDropC": 2, "openWindowDropSeconds": 120 }
```
- `GET /api/status` → current state, temperature, timers
- `POST /api/override` → manual override on/off for seconds. Example body:
```json
{ "mode": "on", "durationSeconds": 900 }
```

## Structure
- `src/models/` Sequelize setup and models (`Config`, `Log`)
- `src/services/` Temperature, AC, Logger, StateMachine
- `src/controllers/` Express handlers
- `src/routes.ts` Routes
- `src/app.ts` App factory
- `src/index.ts` Entry + monitor loop

## Notes
- Hysteresis: AC turns on at `expectedTemp - hysteresis`, off at `expectedTemp + hysteresis`.
- Open-window detection: if temperature drops >= `openWindowDropC` within `openWindowDropSeconds`, enter `OpenWindow` for `openWindowDurationSeconds`.
- Cooldown prevents immediate restart after turning off.
