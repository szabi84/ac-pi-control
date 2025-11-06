import { Config, StatusReport } from './types';

async function http<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
	const res = await fetch(input, {
		...init,
		headers: {
			'Content-Type': 'application/json',
			...(init?.headers || {}),
		},
	});
	if (!res.ok) {
		let detail = '';
		try {
			const data = (await res.json()) as any;
			detail = data?.error || res.statusText;
		} catch {}
		throw new Error(detail || `HTTP ${res.status}`);
	}
	return res.json() as Promise<T>;
}

export function getConfig(): Promise<Config> {
	return http<Config>('/api/config');
}

export function updateConfig(cfg: Partial<Config>): Promise<Config> {
	return http<Config>('/api/config', { method: 'POST', body: JSON.stringify(cfg) });
}

export function getStatus(): Promise<StatusReport> {
	return http<StatusReport>('/api/status');
}
