import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import axios from "axios";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from "@mui/material";

const API = import.meta.env.VITE_PUBLIC_API_BASE;
const EMAIL_KEY = "zillacode-email";
const SKIPPED_KEY = "zillacode-email-skipped";
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const ProgressContext = createContext(null);

function readStorage(storage, key) {
  try {
    return storage.getItem(key) || "";
  } catch {
    return "";
  }
}

function writeStorage(storage, key, value) {
  try {
    if (value) storage.setItem(key, value);
    else storage.removeItem(key);
  } catch {
    /* storage can be unavailable (private mode) - progress still works for this tab */
  }
}

export function ProgressProvider({ children }) {
  const [email, setEmail] = useState(() =>
    readStorage(window.localStorage, EMAIL_KEY),
  );
  const [progress, setProgress] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(
    () =>
      !readStorage(window.localStorage, EMAIL_KEY) &&
      !readStorage(window.sessionStorage, SKIPPED_KEY),
  );

  const refresh = useCallback(async (forEmail) => {
    if (!forEmail) {
      setProgress(null);
      return;
    }
    try {
      const res = await axios.post(
        API + "/progress",
        JSON.stringify({ email: forEmail }),
        { headers: { "Content-Type": "application/json" } },
      );
      setProgress(res.data);
    } catch {
      /* backend unreachable: keep whatever we had */
    }
  }, []);

  useEffect(() => {
    refresh(email);
  }, [email, refresh]);

  // Returns an error message, or "" on success.
  const login = useCallback(async (rawEmail) => {
    const value = rawEmail.trim().toLowerCase();
    if (!EMAIL_RE.test(value)) return "Please enter a valid email address.";
    try {
      const res = await axios.post(
        API + "/progress",
        JSON.stringify({ email: value }),
        { headers: { "Content-Type": "application/json" } },
      );
      writeStorage(window.localStorage, EMAIL_KEY, value);
      setEmail(value);
      setProgress(res.data);
      setDialogOpen(false);
      return "";
    } catch (err) {
      return (
        err.response?.data?.error ??
        "Could not reach the server. Is the backend running?"
      );
    }
  }, []);

  const logout = useCallback(() => {
    writeStorage(window.localStorage, EMAIL_KEY, "");
    setEmail("");
    setProgress(null);
  }, []);

  const closeDialog = useCallback(() => {
    writeStorage(window.sessionStorage, SKIPPED_KEY, "1");
    setDialogOpen(false);
  }, []);

  const value = useMemo(() => {
    const solvedSet = new Set(progress?.solved_problems ?? []);
    return {
      email,
      progress,
      solvedSet,
      isSolved: (n) => solvedSet.has(Number(n)),
      languagesSolved: (n) => [
        ...new Set(
          (progress?.solves ?? [])
            .filter((s) => s.problem === Number(n))
            .map((s) => s.language),
        ),
      ],
      setProgress,
      login,
      logout,
      openDialog: () => setDialogOpen(true),
    };
  }, [email, progress, login, logout]);

  return (
    <ProgressContext.Provider value={value}>
      {children}
      <EmailDialog
        open={dialogOpen}
        currentEmail={email}
        onSubmit={login}
        onClose={closeDialog}
        onLogout={logout}
      />
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside ProgressProvider");
  return ctx;
}

function EmailDialog({ open, currentEmail, onSubmit, onClose, onLogout }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setText(currentEmail);
      setError("");
    }
  }, [open, currentEmail]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(await onSubmit(text));
    setBusy(false);
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit} noValidate>
        <DialogTitle>
          {currentEmail ? "Switch account" : "Track your progress"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            No password, no sign-up. Enter your email and the problems you solve
            will be saved under it. Use the same email any time to pick up where
            you left off.
          </DialogContentText>
          <TextField
            autoFocus
            fullWidth
            type="email"
            label="Email"
            value={text}
            onChange={(e) => setText(e.target.value)}
            error={!!error}
            helperText={error}
            inputProps={{ "aria-label": "Email" }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          {currentEmail && (
            <Button
              color="error"
              onClick={() => {
                onLogout();
                onClose();
              }}
              sx={{ mr: "auto" }}
            >
              Sign out
            </Button>
          )}
          <Button onClick={onClose}>{currentEmail ? "Cancel" : "Skip"}</Button>
          <Button type="submit" variant="contained" disabled={busy}>
            Start tracking
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
