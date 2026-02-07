import React from "react";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

type ThemeMode = "dark" | "light";

const ThemeModeContext = React.createContext<{
  mode: ThemeMode;
  toggle: () => void;
}>({ mode: "dark", toggle: () => {} });

export function useThemeMode() {
  return React.useContext(ThemeModeContext);
}

function buildTheme(mode: ThemeMode) {
  const isDark = mode === "dark";

  return createTheme({
    shape: { borderRadius: 14 },
    typography: {
      fontFamily: [
        "Inter",
        "system-ui",
        "-apple-system",
        "Segoe UI",
        "Roboto",
        "Arial",
        "sans-serif",
      ].join(","),
      h5: { fontWeight: 900, letterSpacing: -0.4 },
      h6: { fontWeight: 900, letterSpacing: -0.2 },
      button: { textTransform: "none", fontWeight: 800 },
    },
    palette: {
      mode,
      background: {
        default: isDark ? "#0B1020" : "#F6F7FB",
        paper: isDark ? "rgba(255,255,255,0.06)" : "#FFFFFF",
      },
    },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            border: isDark ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(15,20,35,0.08)",
          },
        },
      },
      MuiButton: {
        styleOverrides: { root: { borderRadius: 12, paddingInline: 16, paddingBlock: 10 } },
      },
    },
  });
}

export function SmartThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = React.useState<ThemeMode>(() => {
    return (localStorage.getItem("themeMode") as ThemeMode) || "dark";
  });

  const toggle = () => {
    setMode((m) => {
      const next = m === "dark" ? "light" : "dark";
      localStorage.setItem("themeMode", next);
      return next;
    });
  };

  const theme = React.useMemo(() => buildTheme(mode), [mode]);

  return (
    <ThemeModeContext.Provider value={{ mode, toggle }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}
