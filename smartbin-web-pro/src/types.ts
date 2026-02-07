export type Role = "admin" | "agent";

export type User = {
  email: string;
  role: Role;
  name?: string;
};

export type Bin = {
  _id?: string;
  binId: string;
  name?: string;
  zone?: string;
  location?: { lat?: number; lng?: number; address?: string };
  thresholds?: { fullPct?: number; offlineMinutes?: number };
  status?: "OK" | "MED" | "FULL" | "OFFLINE";
  lastReading?: Reading | null;
};

export type Reading = {
  _id?: string;
  binId: string;
  fillLevel: number;
  distanceInsideCm: number;
  distanceOutsideCm: number;
  createdAt: string;
};

export type Stats = {
  totalBins: number;
  ok: number;
  med: number;
  full: number;
  offline: number;
};

export type Collection = {
  _id?: string;
  binId: string;
  agentId?: any;
  note?: string;
  createdAt: string;
};
