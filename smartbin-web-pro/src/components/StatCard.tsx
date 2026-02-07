import { Box, Paper, Typography } from "@mui/material";

export default function StatCard({
  title,
  value,
  hint,
}: {
  title: string;
  value: any;
  hint?: string;
}) {
  return (
    <Paper
      sx={{
        p: 2.2,
        borderRadius: 4,
        bgcolor: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
      }}
    >
      <Typography color="text.secondary" sx={{ fontSize: 12, fontWeight: 700 }}>
        {title}
      </Typography>

      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, mt: 0.7 }}>
        <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.6 }}>
          {value ?? "—"}
        </Typography>
      </Box>

      {hint && (
        <Typography color="text.secondary" sx={{ mt: 0.6, fontSize: 12 }}>
          {hint}
        </Typography>
      )}
    </Paper>
  );
}
