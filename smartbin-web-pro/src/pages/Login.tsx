import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSnackbar } from "notistack";
import { login } from "../auth";
import { formatErr } from "../utils";
import {
  Box,
  Button,
  Paper,
  TextField,
  Typography,
  Divider,
} from "@mui/material";

export default function Login() {
  const nav = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const [email, setEmail] = useState("admin@smartbin.com");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      enqueueSnackbar("Connexion réussie ✅", { variant: "success" });
      nav("/");
    } catch (err: any) {
      enqueueSnackbar(formatErr(err), { variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        p: 2,
        background:
          "radial-gradient(1200px 600px at 20% 10%, rgba(86,120,255,0.22), transparent 60%), radial-gradient(900px 500px at 80% 80%, rgba(0,212,255,0.14), transparent 60%)",
      }}
    >
      <Paper
        sx={{
          width: "100%",
          maxWidth: 520,
          p: 4,
          borderRadius: 5,
          bgcolor: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.10)",
          boxShadow: "0 30px 90px rgba(0,0,0,0.45)",
          backdropFilter: "blur(14px)",
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: -0.4 }}>
          SmartBin PRO
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.6 }}>
          Gestion intelligente des déchets (IoT + Dashboard).
        </Typography>

        <Divider sx={{ my: 3, opacity: 0.25 }} />

        <form onSubmit={onSubmit}>
          <TextField
            fullWidth
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Mot de passe"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            margin="normal"
          />

          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 2, py: 1.2, borderRadius: 3 }}
            disabled={loading}
          >
            {loading ? "Connexion..." : "Se connecter"}
          </Button>
        </form>

        <Typography color="text.secondary" sx={{ mt: 2, fontSize: 12 }}>
          Astuce: utilise admin@smartbin.com / admin123 pour tester.
        </Typography>
      </Paper>
    </Box>
  );
}
