import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { logout, getUser } from "../auth";
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Chip,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Tooltip,
  useMediaQuery,
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import LogoutIcon from "@mui/icons-material/Logout";
import RecyclingIcon from "@mui/icons-material/Recycling";
import MenuIcon from "@mui/icons-material/Menu";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import { useTheme } from "@mui/material/styles";
import { useThemeMode } from "../theme";
import React from "react";

const drawerWidth = 280;

export default function Shell() {
  const nav = useNavigate();
  const user = getUser();
  const isAdmin = user?.role === "admin";
  const { mode, toggle } = useThemeMode();

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));

  // mobile drawer open
  const [mobileOpen, setMobileOpen] = React.useState(false);
  // desktop collapse
  const [collapsed, setCollapsed] = React.useState(false);

  const links = [
    { to: "/", label: "Dashboard", icon: <DashboardIcon /> },
    { to: "/bins", label: "Bins", icon: <DeleteOutlineIcon /> },
    { to: "/collections", label: "Collections", icon: <RecyclingIcon /> },
    ...(isAdmin ? [{ to: "/users", label: "Users", icon: <PeopleAltIcon /> }] : []),
  ];

  const drawerContent = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Toolbar sx={{ px: 2, gap: 1 }}>
        <Badge overlap="circular" variant="dot" color="success">
          <Avatar sx={{ bgcolor: "rgba(255,255,255,0.12)" }}>
            {user?.email?.[0]?.toUpperCase() || "S"}
          </Avatar>
        </Badge>
        {!collapsed && (
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 900, lineHeight: 1.2 }}>
              {user?.name || "SmartBin User"}
            </Typography>
            <Typography color="text.secondary" sx={{ fontSize: 12 }}>
              {user?.role || "agent"}
            </Typography>
          </Box>
        )}

        {/* Collapse button only on desktop */}
        {!isMobile && (
          <Box sx={{ flexGrow: 1, display: "flex", justifyContent: "flex-end" }}>
            <IconButton
              onClick={() => setCollapsed((v) => !v)}
              sx={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 2 }}
            >
              <ChevronLeftIcon
                sx={{
                  transform: collapsed ? "rotate(180deg)" : "rotate(0deg)",
                  transition: "200ms",
                }}
              />
            </IconButton>
          </Box>
        )}
      </Toolbar>

      <List sx={{ px: 1, mt: 1 }}>
        {links.map((l) => (
          <ListItemButton
            key={l.to}
            component={NavLink}
            to={l.to}
            onClick={() => isMobile && setMobileOpen(false)}
            sx={{
              borderRadius: 3,
              mx: 1,
              my: 0.6,
              "&.active": {
                bgcolor: "rgba(255,255,255,0.10)",
                border: "1px solid rgba(255,255,255,0.14)",
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 42 }}>{l.icon}</ListItemIcon>
            {!collapsed && (
              <ListItemText primary={l.label} primaryTypographyProps={{ fontWeight: 900 }} />
            )}
          </ListItemButton>
        ))}
      </List>

      <Box sx={{ flexGrow: 1 }} />

      {!collapsed && (
        <Box
          sx={{
            m: 2,
            p: 1.5,
            borderRadius: 3,
            bgcolor: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <Typography sx={{ fontWeight: 900, fontSize: 13 }}>Tips</Typography>
          <Typography color="text.secondary" sx={{ fontSize: 12, mt: 0.5 }}>
            Ajoute des readings pour voir les graphes évoluer.
          </Typography>
        </Box>
      )}
    </Box>
  );

  // width changes on desktop if collapsed
  const desktopDrawerWidth = collapsed ? 88 : drawerWidth;

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      {/* TOP BAR */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          zIndex: 1201,
          bgcolor: "rgba(10,14,28,0.6)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <Toolbar sx={{ gap: 2 }}>
          {/* MENU button */}
          <IconButton
            onClick={() => {
              if (isMobile) setMobileOpen(true);
              else setCollapsed((v) => !v);
            }}
            sx={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 2 }}
          >
            <MenuIcon />
          </IconButton>

          <Typography variant="h6" sx={{ fontWeight: 900, letterSpacing: -0.3 }}>
            SmartBin PRO
          </Typography>

          <Box sx={{ flexGrow: 1 }} />

          {user && !isMobile && (
            <Chip
              label={`${user.role.toUpperCase()} • ${user.email}`}
              variant="outlined"
              sx={{ borderColor: "rgba(255,255,255,0.18)" }}
            />
          )}

          <Tooltip title={mode === "dark" ? "Light mode" : "Dark mode"}>
            <IconButton
              onClick={toggle}
              sx={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 2 }}
            >
              {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>

          <Tooltip title="Logout">
            <IconButton
              onClick={() => {
                logout();
                nav("/login");
              }}
              sx={{ border: "1px solid rgba(255,255,255,0.10)", borderRadius: 2 }}
            >
              <LogoutIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      {/* MOBILE Drawer */}
      {isMobile && (
        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          sx={{
            [`& .MuiDrawer-paper`]: {
              width: drawerWidth,
              bgcolor: "rgba(255,255,255,0.04)",
              borderRight: "1px solid rgba(255,255,255,0.06)",
              backdropFilter: "blur(12px)",
            },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      {/* DESKTOP Drawer */}
      {!isMobile && (
        <Drawer
          variant="permanent"
          sx={{
            width: desktopDrawerWidth,
            flexShrink: 0,
            [`& .MuiDrawer-paper`]: {
              width: desktopDrawerWidth,
              boxSizing: "border-box",
              bgcolor: "rgba(255,255,255,0.04)",
              borderRight: "1px solid rgba(255,255,255,0.06)",
              backdropFilter: "blur(12px)",
              transition: "width 220ms",
              overflowX: "hidden",
            },
          }}
        >
          {drawerContent}
        </Drawer>
      )}

      {/* MAIN */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          transition: "all 220ms",
        }}
      >
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
