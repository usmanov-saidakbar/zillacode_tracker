import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ThemeProvider as MuiThemeProvider, createTheme } from "@mui/material/styles";

const KEY = "zillacode-theme";

const ThemeModeContext = createContext(null);

function storedMode() {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

function systemMode() {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

const muiThemes = {
  light: createTheme({ palette: { mode: "light" } }),
  dark: createTheme({
    palette: {
      mode: "dark",
      primary: { main: "#60a5fa" },
      background: { default: "#0f172a", paper: "#1e293b" },
      text: { primary: "#e2e8f0", secondary: "#94a3b8" },
      divider: "#334155",
    },
  }),
};

export function ThemeModeProvider({ children }) {
  // First visit follows the OS setting; once the user clicks the toggle, their choice wins.
  const [mode, setMode] = useState(() => storedMode() ?? systemMode());

  useEffect(() => {
    document.documentElement.classList.toggle("dark", mode === "dark");
  }, [mode]);

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!query) return undefined;
    const onChange = () => {
      if (!storedMode()) setMode(query.matches ? "dark" : "light");
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const toggle = useCallback(() => {
    setMode((current) => {
      const next = current === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem(KEY, next);
      } catch {
        /* storage unavailable: the choice still applies until reload */
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ mode, isDark: mode === "dark", toggle }),
    [mode, toggle],
  );

  return (
    <ThemeModeContext.Provider value={value}>
      <MuiThemeProvider theme={muiThemes[mode]}>{children}</MuiThemeProvider>
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode() {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) throw new Error("useThemeMode must be used inside ThemeModeProvider");
  return ctx;
}
