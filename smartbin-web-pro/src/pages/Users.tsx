import { useState } from "react";
import PageHeader from "../components/PageHeader";
import { api } from "../api";
import { getUser } from "../auth";
import { useSnackbar } from "notistack";
import { formatErr } from "../utils";
import { Paper, Stack, TextField, Button, MenuItem, Select, Typography } from "@mui/material";

export default function Users() {
  const user = getUser();
  const { enqueueSnackbar } = useSnackbar();

  const [email, setEmail] = useState("agent1@smartbin.com");
  const [password, setPassword] = useState("agent123");
  const [role, setRole] = useState<"admin" | "agent">("agent");
  const [name, setName] = useState("Agent 1");

  async function create() {
    try {
      await api.post("/api/users", { email, password, role, name });
      enqueueSnackbar("Utilisateur créé ✅", { variant: "success" });
    } catch (err: any) {
      enqueueSnackbar(formatErr(err), { variant: "error" });
    }
  }

  if (user?.role !== "admin") {
    return (
      <Paper sx={{ p: 2 }}>
        <Typography>Accès refusé (admin uniquement).</Typography>
      </Paper>
    );
  }

  return (
    <>
      <PageHeader title="Users" subtitle="Créer des agents/admin (JWT sécurisé)" />
      <Paper sx={{ p: 2 }}>
        <Stack spacing={2} sx={{ maxWidth: 520 }}>
          <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Select value={role} onChange={(e) => setRole(e.target.value as any)}>
            <MenuItem value="agent">agent</MenuItem>
            <MenuItem value="admin">admin</MenuItem>
          </Select>

          <Button variant="contained" onClick={create}>Create User</Button>
        </Stack>
      </Paper>
    </>
  );
}
