import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import type { Bin, Stats } from "../types";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import LoadingBlock from "../components/LoadingBlock";
import { Grid, Paper, Stack, Typography, Chip, Divider } from "@mui/material";
import { useSnackbar } from "notistack";
import { formatErr, statusColor } from "../utils";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [bins, setBins] = useState<Bin[] | null>(null);
  const [loading, setLoading] = useState(true);
  const { enqueueSnackbar } = useSnackbar();

  async function load() {
    try {
      const [s, b] = await Promise.all([api.get("/api/stats"), api.get("/api/bins")]);
      setStats(s.data);
      setBins(b.data);
    } catch (err: any) {
      enqueueSnackbar(formatErr(err), { variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  const series = useMemo(() => {
    if (!bins) return [];
    // chart: last fill level per bin (simple global view)
    return bins
      .filter((b) => b.lastReading)
      .slice(0, 12)
      .map((b) => ({
        bin: b.binId,
        fill: b.lastReading?.fillLevel ?? 0,
      }));
  }, [bins]);

  const fullBins = useMemo(() => (bins || []).filter((b) => b.status === "FULL"), [bins]);
  const offlineBins = useMemo(() => (bins || []).filter((b) => b.status === "OFFLINE"), [bins]);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Vue globale (refresh 5s) + alertes" />

      {loading ? (
        <LoadingBlock />
      ) : (
        <Stack spacing={2}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={3}><StatCard title="TOTAL BINS" value={stats?.totalBins} hint="Nombre total" /></Grid>
            <Grid item xs={12} md={3}><StatCard title="OK" value={stats?.ok} hint="Sous 50%" /></Grid>
            <Grid item xs={12} md={3}><StatCard title="MED" value={stats?.med} hint="50–84%" /></Grid>
            <Grid item xs={12} md={3}><StatCard title="FULL" value={stats?.full} hint=">= seuil (85%)" /></Grid>
          </Grid>

          <Grid container spacing={2}>
            <Grid item xs={12} md={7}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 900, mb: 1 }}>
                  Last Fill Level per Bin
                </Typography>
                <Typography color="text.secondary" sx={{ fontSize: 12, mb: 2 }}>
                  Graph global basé sur la dernière lecture de chaque poubelle
                </Typography>

                <div style={{ width: "100%", height: 320 }}>
                  <ResponsiveContainer>
                    <LineChart data={series}>
                      <XAxis dataKey="bin" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Line type="monotone" dataKey="fill" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Paper>
            </Grid>

            <Grid item xs={12} md={5}>
              <Paper sx={{ p: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 900 }}>
                  Alerts
                </Typography>
                <Typography color="text.secondary" sx={{ fontSize: 12, mb: 2 }}>
                  Poubelles à traiter en priorité
                </Typography>

                <Stack spacing={1.2}>
                  <Typography sx={{ fontWeight: 900 }}>FULL ({fullBins.length})</Typography>
                  {fullBins.length === 0 ? (
                    <Typography color="text.secondary">Aucune.</Typography>
                  ) : (
                    <Stack direction="row" flexWrap="wrap" gap={1}>
                      {fullBins.slice(0, 10).map((b) => (
                        <Chip
                          key={b.binId}
                          label={`${b.binId} • ${b.lastReading?.fillLevel ?? "—"}%`}
                          color={statusColor(b.status)}
                        />
                      ))}
                    </Stack>
                  )}

                  <Divider sx={{ opacity: 0.25 }} />

                  <Typography sx={{ fontWeight: 900 }}>OFFLINE ({offlineBins.length})</Typography>
                  {offlineBins.length === 0 ? (
                    <Typography color="text.secondary">Aucune.</Typography>
                  ) : (
                    <Stack direction="row" flexWrap="wrap" gap={1}>
                      {offlineBins.slice(0, 10).map((b) => (
                        <Chip key={b.binId} label={b.binId} color={statusColor(b.status)} />
                      ))}
                    </Stack>
                  )}
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      )}
    </>
  );
}
