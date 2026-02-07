import { Button, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function NotFound() {
  const nav = useNavigate();
  return (
    <>
      <Typography variant="h4" sx={{ mb: 1 }}>404</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Page introuvable
      </Typography>
      <Button variant="contained" onClick={() => nav("/")}>Retour</Button>
    </>
  );
}
