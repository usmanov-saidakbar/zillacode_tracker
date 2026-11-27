"""Tiny email-keyed progress tracker (no login, no passwords).

Every correct submission is stored as one row per (email, problem, language),
the first time that combination is solved. That is enough to show:
  * which problems are solved (distinct problem numbers)
  * a daily activity grid (solved_at timestamps, bucketed by the browser)
  * streaks and totals
"""

import os
import re
import sqlite3
import threading
from datetime import datetime, timezone

DB_PATH = os.environ.get("PROGRESS_DB_PATH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "progress.db"))

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

_lock = threading.Lock()


def normalize_email(email):
    """Lower-case + trim. Returns None if it does not look like an email."""
    if not isinstance(email, str):
        return None
    email = email.strip().lower()
    if len(email) > 254 or not EMAIL_RE.match(email):
        return None
    return email


def _connect():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS solves (
            email     TEXT NOT NULL,
            problem   INTEGER NOT NULL,
            language  TEXT NOT NULL,
            solved_at TEXT NOT NULL,
            PRIMARY KEY (email, problem, language)
        )
        """
    )
    return conn


def record_solve(email, problem, language):
    """Store a correct submission. Returns True if it is the first time for this
    (email, problem, language), False if it was already recorded."""
    with _lock:
        conn = _connect()
        try:
            cur = conn.execute(
                "INSERT OR IGNORE INTO solves (email, problem, language, solved_at) VALUES (?, ?, ?, ?)",
                (email, int(problem), language, datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")),
            )
            conn.commit()
            return cur.rowcount == 1
        finally:
            conn.close()


def get_progress(email):
    with _lock:
        conn = _connect()
        try:
            rows = conn.execute(
                "SELECT problem, language, solved_at FROM solves WHERE email = ? ORDER BY solved_at",
                (email,),
            ).fetchall()
        finally:
            conn.close()

    solves = [{"problem": r["problem"], "language": r["language"], "solved_at": r["solved_at"]} for r in rows]
    return {
        "email": email,
        "solved_problems": sorted({s["problem"] for s in solves}),
        "solves": solves,
    }
