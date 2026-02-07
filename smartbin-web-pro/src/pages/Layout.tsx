import React from "react";
import { Outlet, Link, useNavigate } from "react-router-dom";
import { clearToken } from "../api";
import { AppBar, Toolbar, Typography, Button, Box } from "@mui/material";

export default function Layout() {
  const nav = useNavigate();
  function logout() {
    clearToken();
    nav("/login");
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar sx={{ display:"flex", gap: 2 }}>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>SmartBin</Typography>
          <Button color="inherit" component={Link} to="/">Dashboard</Button>
          <Button color="inherit" component={Link} to="/bins">Poubelles</Button>
          <Box sx={{ flexGrow: 0 }} />
          <Button color="inherit" onClick={logout}>Logout</Button>
        </Toolbar>
      </AppBar>
      <Box sx={{ p: 2 }}>
        <Outlet />
      </Box>
    </>
  );
}
