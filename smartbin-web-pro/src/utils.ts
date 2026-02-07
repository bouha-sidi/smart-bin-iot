export function formatErr(err: any) {
  return err?.response?.data?.error || err?.message || "Erreur inconnue";
}

export function statusColor(status?: string) {
  // MUI Chip color: default | primary | secondary | error | info | success | warning
  if (status === "FULL") return "error";
  if (status === "MED") return "warning";
  if (status === "OK") return "success";
  if (status === "OFFLINE") return "default";
  return "default";
}
