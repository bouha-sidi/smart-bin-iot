import { useEffect, useState } from "react";
import { api } from "../api";
import type { Bin } from "../types";
import PageHeader from "../components/PageHeader";
import { Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography, Chip } from "@mui/material";
import { statusColor } from "../utils";

export default function Collections() {
  const [bins, setBins] = useState<Bin[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await api.get("/api/bins");
      setBins(data);
    })();
  }, []);

  const need = bins.filter((b) => b.status === "FULL" || b.status === "MED");

  return (
    <>
      <PageHeader title="Collections" subtitle="Poubelles à prioriser (MED/FULL)" />

      <Paper sx={{ p: 2 }}>
        {need.length === 0 ? (
          <Typography color="text.secondary">Aucune poubelle prioritaire.</Typography>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Bin</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Fill %</TableCell>
                <TableCell>Last Seen</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {need.map((b) => (
                <TableRow key={b.binId}>
                  <TableCell>{b.binId}</TableCell>
                  <TableCell><Chip label={b.status} color={statusColor(b.status)} /></TableCell>
                  <TableCell>{b.lastReading?.fillLevel ?? "—"}</TableCell>
                  <TableCell>{b.lastReading?.createdAt ? new Date(b.lastReading.createdAt).toLocaleString() : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>
    </>
  );
}
