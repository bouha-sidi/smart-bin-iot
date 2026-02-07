import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import type { Bin } from "../types";
import PageHeader from "../components/PageHeader";
import ConfirmDialog from "../components/ConfirmDialog";
import { formatErr, statusColor } from "../utils";
import {
  Box,
  Button,
  Chip,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TableContainer,
  TablePagination,
  Tooltip,
} from "@mui/material";
import { Link as RLink } from "react-router-dom";
import { useSnackbar } from "notistack";
import { getUser } from "../auth";
import DeleteIcon from "@mui/icons-material/Delete";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

export default function Bins() {
  const user = getUser();
  const isAdmin = user?.role === "admin";
  const { enqueueSnackbar } = useSnackbar();

  const [bins, setBins] = useState<Bin[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("ALL");

  const [del, setDel] = useState<Bin | null>(null);

  const [openCreate, setOpenCreate] = useState(false);
  const [cBinId, setCBinId] = useState("BIN-001");
  const [cName, setCName] = useState("Poubelle Centrale");
  const [cZone, setCZone] = useState("Campus");

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(8);

  async function load() {
    const { data } = await api.get("/api/bins");
    setBins(data);
  }

  useEffect(() => {
    load().catch((err) => enqueueSnackbar(formatErr(err), { variant: "error" }));
  }, []);

  const filtered = useMemo(() => {
    return bins.filter((b) => {
      const text = `${b.binId} ${b.name ?? ""} ${b.zone ?? ""}`.toLowerCase();
      const okQ = text.includes(q.toLowerCase());
      const okS = status === "ALL" ? true : b.status === status;
      return okQ && okS;
    });
  }, [bins, q, status]);

  const paged = useMemo(() => {
    const start = page * rowsPerPage;
    return filtered.slice(start, start + rowsPerPage);
  }, [filtered, page, rowsPerPage]);

  async function createBin() {
    try {
      await api.post("/api/bins", { binId: cBinId, name: cName, zone: cZone });
      enqueueSnackbar("Bin créé ✅", { variant: "success" });
      setOpenCreate(false);
      await load();
    } catch (err: any) {
      enqueueSnackbar(formatErr(err), { variant: "error" });
    }
  }

  async function deleteBin(binId: string) {
    try {
      await api.delete(`/api/bins/${binId}`);
      enqueueSnackbar("Bin supprimé ✅", { variant: "success" });
      setDel(null);
      await load();
    } catch (err: any) {
      enqueueSnackbar(formatErr(err), { variant: "error" });
    }
  }

  return (
    <>
      <PageHeader
        title="Bins"
        subtitle="Gestion avancée: recherche, filtre, pagination"
        right={
          isAdmin ? (
            <Button variant="contained" onClick={() => setOpenCreate(true)}>
              + New Bin
            </Button>
          ) : null
        }
      />

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mb: 2 }}>
          <TextField label="Search" value={q} onChange={(e) => setQ(e.target.value)} fullWidth />
          <Select value={status} onChange={(e) => setStatus(String(e.target.value))} sx={{ minWidth: 190 }}>
            <MenuItem value="ALL">All</MenuItem>
            <MenuItem value="OK">OK</MenuItem>
            <MenuItem value="MED">MED</MenuItem>
            <MenuItem value="FULL">FULL</MenuItem>
            <MenuItem value="OFFLINE">OFFLINE</MenuItem>
          </Select>
        </Stack>

        {filtered.length === 0 ? (
          <Box sx={{ py: 6, textAlign: "center" }}>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>Aucun bin</Typography>
            <Typography color="text.secondary">Crée une poubelle ou change les filtres.</Typography>
          </Box>
        ) : (
          <TableContainer sx={{ borderRadius: 4 }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 900 }}>Bin</TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>Zone</TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>Fill %</TableCell>
                  <TableCell sx={{ fontWeight: 900 }}>Last Seen</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 900 }}>Actions</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {paged.map((b) => (
                  <TableRow key={b.binId} hover sx={{ "&:hover": { bgcolor: "rgba(255,255,255,0.04)" } }}>
                    <TableCell>
                      <Typography sx={{ fontWeight: 900 }}>{b.binId}</Typography>
                      <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                        {b.location?.address || ""}
                      </Typography>
                    </TableCell>
                    <TableCell>{b.name || "—"}</TableCell>
                    <TableCell>{b.zone || "—"}</TableCell>
                    <TableCell>
                      <Chip label={b.status || "—"} color={statusColor(b.status)} />
                    </TableCell>
                    <TableCell>{b.lastReading?.fillLevel ?? "—"}</TableCell>
                    <TableCell>
                      {b.lastReading?.createdAt ? new Date(b.lastReading.createdAt).toLocaleString() : "—"}
                    </TableCell>

                    <TableCell align="right">
                      <Tooltip title="Open details">
                        <IconButtonLink to={`/bins/${b.binId}`}>
                          <OpenInNewIcon fontSize="small" />
                        </IconButtonLink>
                      </Tooltip>

                      {isAdmin && (
                        <Tooltip title="Delete">
                          <Button
                            color="error"
                            onClick={() => setDel(b)}
                            startIcon={<DeleteIcon />}
                            sx={{ ml: 1 }}
                          >
                            Delete
                          </Button>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <TablePagination
              component="div"
              count={filtered.length}
              page={page}
              onPageChange={(_, p) => setPage(p)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[5, 8, 10, 20]}
            />
          </TableContainer>
        )}
      </Paper>

      <Dialog open={openCreate} onClose={() => setOpenCreate(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create Bin</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="binId" value={cBinId} onChange={(e) => setCBinId(e.target.value)} />
            <TextField label="name" value={cName} onChange={(e) => setCName(e.target.value)} />
            <TextField label="zone" value={cZone} onChange={(e) => setCZone(e.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCreate(false)}>Cancel</Button>
          <Button variant="contained" onClick={createBin}>Create</Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={!!del}
        title="Delete Bin"
        message={`Supprimer ${del?.binId} ?`}
        confirmText="Delete"
        onClose={() => setDel(null)}
        onConfirm={() => del && deleteBin(del.binId)}
      />
    </>
  );
}

function IconButtonLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Button component={RLink} to={to} variant="outlined" sx={{ minWidth: 44, px: 1.2, py: 1 }}>
      {children}
    </Button>
  );
}
