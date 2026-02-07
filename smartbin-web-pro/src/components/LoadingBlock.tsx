import { Paper, Skeleton } from "@mui/material";

export default function LoadingBlock() {
  return (
    <Paper sx={{ p: 2 }}>
      <Skeleton height={30} />
      <Skeleton height={30} />
      <Skeleton height={30} />
    </Paper>
  );
}
