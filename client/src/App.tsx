import { useEffect, useMemo, useState } from 'react';
import {
	AppBar,
	Box,
	Button,
	Card,
	CardActions,
	CardContent,
	Container,
	FormControl,
	Grid,
	IconButton,
	InputLabel,
	MenuItem,
	Select,
	SelectChangeEvent,
	Snackbar,
	TextField,
	Toolbar,
	Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import SaveIcon from '@mui/icons-material/Save';
import { getConfig, getStatus, updateConfig } from './api';
import { Config, QuietMode, StatusReport } from './types';

function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [data, setData] = useState<T | null>(null);
	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);
		fn()
			.then((d) => {
				if (!cancelled) setData(d);
			})
			.catch((e: any) => !cancelled && setError(e?.message || 'Error'))
			.finally(() => !cancelled && setLoading(false));
		return () => {
			cancelled = true;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, deps);
	return { loading, error, data, setData } as const;
}

function formatUntil(ts: string | null) {
	if (!ts) return '-';
	try {
		const d = new Date(ts);
		return d.toLocaleString();
	} catch {
		return '-';
	}
}

export default function App() {
	const status = useAsync<StatusReport>(() => getStatus(), []);
	const config = useAsync<Config>(() => getConfig(), []);

	const [expectedTemp, setExpectedTemp] = useState('');
	const [hysteresis, setHysteresis] = useState('');
	const [openWindowDropC, setOpenWindowDropC] = useState('');
	const [quietMode, setQuietMode] = useState<QuietMode>('off');
	const [saving, setSaving] = useState(false);
	const [snackbar, setSnackbar] = useState<string | null>(null);

	useEffect(() => {
		if (config.data) {
			setExpectedTemp(String(config.data.expectedTemp));
			setHysteresis(String(config.data.hysteresis));
			setOpenWindowDropC(String(config.data.openWindowDropC));
			setQuietMode(config.data.quietMode);
		}
	}, [config.data]);

	const canSave = useMemo(() => {
		const t = Number(expectedTemp);
		const h = Number(hysteresis);
		const d = Number(openWindowDropC);
		return Number.isFinite(t) && Number.isFinite(h) && Number.isFinite(d);
	}, [expectedTemp, hysteresis, openWindowDropC]);

	async function handleSave() {
		if (!canSave) return;
		setSaving(true);
		try {
			const updated = await updateConfig({
				expectedTemp: Number(expectedTemp),
				hysteresis: Number(hysteresis),
				openWindowDropC: Number(openWindowDropC),
				quietMode,
			});
			config.setData(updated);
			setSnackbar('Configuration updated');
		} catch (e: any) {
			setSnackbar(e?.message || 'Failed to update');
		} finally {
			setSaving(false);
		}
	}

	function reloadStatus() {
		// force reload by changing deps using a no-op approach
		status.setData(null as any);
		getStatus()
			.then((s) => status.setData(s))
			.catch((e: any) => setSnackbar(e?.message || 'Failed to load status'));
	}

	return (
		<Box>
			<AppBar position="static">
				<Toolbar>
					<Typography variant="h6" sx={{ flexGrow: 1 }}>
						Air Condition Control
					</Typography>
					<IconButton color="inherit" onClick={reloadStatus} aria-label="refresh status">
						<RefreshIcon />
					</IconButton>
				</Toolbar>
			</AppBar>

			<Container maxWidth="md" sx={{ py: 2 }}>
				<Grid container spacing={2}>
					<Grid item xs={12} md={6}>
						<Card>
							<CardContent>
								<Typography variant="h6" gutterBottom>
									Status
								</Typography>
								<Typography variant="body2" color="text.secondary" gutterBottom>
									Compact view of the current HVAC state
								</Typography>
								<Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', rowGap: 0.5, columnGap: 1 }}>
									<Typography variant="body2">State:</Typography>
									<Typography variant="body1" fontWeight={600}>{status.data?.state ?? (status.loading ? 'Loading…' : '—')}</Typography>
									<Typography variant="body2">Temp:</Typography>
									<Typography variant="body1" fontWeight={600}>
										{status.data?.currentTemperature != null ? `${status.data.currentTemperature.toFixed(1)} °C` : '—'}
									</Typography>
									<Typography variant="body2">Last action:</Typography>
									<Typography variant="body1">{status.data?.lastAction ?? '—'}</Typography>
									<Typography variant="body2">Cooldown until:</Typography>
									<Typography variant="body1">{formatUntil(status.data?.cooldownUntil ?? null)}</Typography>
									<Typography variant="body2">Open window until:</Typography>
									<Typography variant="body1">{formatUntil(status.data?.openWindowUntil ?? null)}</Typography>
									<Typography variant="body2">Override until:</Typography>
									<Typography variant="body1">{formatUntil(status.data?.manualOverrideUntil ?? null)}</Typography>
									<Typography variant="body2">Target ± Hyst:</Typography>
									<Typography variant="body1">{status.data ? `${status.data.expectedTemp} °C ± ${status.data.hysteresis}` : '—'}</Typography>
								</Box>
							</CardContent>
							<CardActions>
								<Button startIcon={<RefreshIcon />} onClick={reloadStatus} disabled={status.loading}>
									Refresh
								</Button>
							</CardActions>
						</Card>
					</Grid>

					<Grid item xs={12} md={6}>
						<Card>
							<CardContent>
								<Typography variant="h6" gutterBottom>
									Configuration
								</Typography>
								<Grid container spacing={2}>
									<Grid item xs={12} sm={6}>
										<TextField
											label="Temperature (°C)"
											fullWidth
											type="number"
											value={expectedTemp}
											onChange={(e) => setExpectedTemp(e.target.value)}
											inputProps={{ step: 0.5 }}
										/>
									</Grid>
									<Grid item xs={12} sm={6}>
										<TextField
											label="Hysteresis (°C)"
											fullWidth
											type="number"
											value={hysteresis}
											onChange={(e) => setHysteresis(e.target.value)}
											inputProps={{ step: 0.1 }}
										/>
									</Grid>
									<Grid item xs={12} sm={6}>
										<TextField
											label="Open Window Drop (°C)"
											fullWidth
											type="number"
											value={openWindowDropC}
											onChange={(e) => setOpenWindowDropC(e.target.value)}
											inputProps={{ step: 0.1 }}
										/>
									</Grid>
									<Grid item xs={12} sm={6}>
										<FormControl fullWidth>
											<InputLabel id="quiet-label">Quiet mode</InputLabel>
											<Select
												labelId="quiet-label"
												label="Quiet mode"
												value={quietMode}
												onChange={(e: SelectChangeEvent) => setQuietMode(e.target.value as QuietMode)}
											>
												<MenuItem value="off">Off</MenuItem>
												<MenuItem value="mode1">Mode 1</MenuItem>
												<MenuItem value="mode2">Mode 2</MenuItem>
												<MenuItem value="mode3">Mode 3</MenuItem>
											</Select>
										</FormControl>
									</Grid>
								</Grid>
							</CardContent>
							<CardActions>
								<Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave} disabled={!canSave || saving}>
									Save
								</Button>
							</CardActions>
						</Card>
					</Grid>
				</Grid>
			</Container>

			<Snackbar
				open={!!snackbar}
				autoHideDuration={3000}
				message={snackbar}
				onClose={() => setSnackbar(null)}
			/>
		</Box>
	);
}
