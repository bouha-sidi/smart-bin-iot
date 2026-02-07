import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import type { Reading, Collection } from "../types";
import PageHeader from "../components/PageHeader";
import ConfirmDialog from "../components/ConfirmDialog";
import { formatErr } from "../utils";
import { Paper, Stack, Typography, Button, TextField, Table, TableHead, TableRow, TableCell, TableBody } from "@mui/material";
import { useSnackbar } from "notistack";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";

export default function BinDetails() {
  const { binId } = useParams();
  const { enqueueSnackbar } = useSnackbar();

  const [rows, setRows] = useState<Reading[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [note, setNote] = useState("");
  const [confirmCollect, setConfirmCollect] = useState(false);

  async function load() {
    const [h, c] = await Promise.all([
      api.get(`/api/readings/history/${binId}?limit=200`),
      api.get(`/api/collections/${binId}`),
    ]);
    setRows(h.data);
    setCollections(c.data);
  }

  useEffect(() => {
    load().catch((err) => enqueueSnackbar(formatErr(err), { variant: "error" }));
  }, [binId]);

  const chart = useMemo(() => {
    return rows.map((r) => ({
      t: new Date(r.createdAt).toLocaleTimeString(),
      fill: r.fillLevel,
    }));
  }, [rows]);

  async function markCollected() {
    try {
      await api.post("/api/collections", { binId, note });
      enqueueSnackbar("Collecte enregistrée ✅", { variant: "success" });
      setNote("");
      setConfirmCollect(false);
      await load();
    } catch (err: any) {
      enqueueSnackbar(formatErr(err), { variant: "error" });
    }
  }

  const last = rows.length ? rows[rows.length - 1] : null;

  return (
    <>
      <PageHeader
        title={`Bin ${binId}`}
        subtitle={`Dernière lecture: ${last ? `${last.fillLevel}% • ${new Date(last.createdAt).toLocaleString()}` : "Aucune"}`}
        right={
          <Button variant="contained" onClick={() => setConfirmCollect(true)}>
            Mark Collected
          </Button>
        }
      />

      <Stack spacing={2}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>Fill level (0–100%)</Typography>
          <div style={{ width: "100%", height: 320 }}>
            <ResponsiveContainer>
              <LineChart data={chart}>
                <XAxis dataKey="t" hide />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="fill" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>Last readings</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell>Fill %</TableCell>
                <TableCell>Inside cm</TableCell>
                <TableCell>Outside cm</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.slice(-20).reverse().map((r) => (
                <TableRow key={r._id}>
                  <TableCell>{new Date(r.createdAt).toLocaleString()}</TableCell>
                  <TableCell>{r.fillLevel}</TableCell>
                  <TableCell>{r.distanceInsideCm}</TableCell>
                  <TableCell>{r.distanceOutsideCm}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>Collections history</Typography>
          {collections.length === 0 ? (
            <Typography color="text.secondary">Aucune collecte encore.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Time</TableCell>
                  <TableCell>Agent</TableCell>
                  <TableCell>Note</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {collections.map((c) => (
                  <TableRow key={c._id}>
                    <TableCell>{new Date(c.createdAt).toLocaleString()}</TableCell>
                    <TableCell>{c.agentId?.email || "—"}</TableCell>
                    <TableCell>{c.note || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Paper>
      </Stack>

      <ConfirmDialog
        open={confirmCollect}
        title="Confirm collection"
        message="Confirmer que la poubelle a été collectée ?"
        confirmText="Confirm"
        onClose={() => setConfirmCollect(false)}
        onConfirm={markCollected}
      />
      {/* note input (simple) */}
      {confirmCollect && (
        <Paper sx={{ p: 2, mt: 2 }}>
          <Typography sx={{ mb: 1 }}>Note (optionnel)</Typography>
          <TextField fullWidth value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex: Collecte effectuée à 10h." />
        </Paper>
      )}
    </>
  );
}
