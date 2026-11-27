import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Typography } from "@material-tailwind/react";
import { Button, LinearProgress } from "@mui/material";
import { Footer } from "@/widgets/layout";
import { useProgress } from "@/progress/progress-context";
import { useThemeMode } from "@/theme/theme-context";
import { rows, NUM_PROBLEMS } from "@/data/problems";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKS = 53;
const CELL = 14; // px, square size
const GAP = 3; // px
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// level 0..4 - empty to most active
const LEVEL_COLORS = {
  light: ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
  dark: ["#2b3a52", "#0e4429", "#006d32", "#26a641", "#39d353"],
};

// Local-calendar day key, so a solve at 11pm counts for *your* day.
function dayKey(date) {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, n) {
  // Date arithmetic via the calendar (not ms) so DST changes don't shift days.
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

function levelFor(count) {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

function computeStats(counts, today) {
  const activeDays = Object.keys(counts).length;

  // Current streak: consecutive active days ending today (or yesterday, so the
  // streak does not read as broken before you have solved something today).
  let cursor = counts[dayKey(today)] ? today : addDays(today, -1);
  let current = 0;
  while (counts[dayKey(cursor)]) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  // Longest streak across all recorded days.
  const sorted = Object.keys(counts).sort();
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const key of sorted) {
    const [y, m, d] = key.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    run = prev && Math.round((date - prev) / DAY_MS) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = date;
  }

  return { activeDays, current, longest };
}

function Heatmap({ counts }) {
  const scrollRef = useRef(null);
  const { isDark } = useThemeMode();
  const levelColors = LEVEL_COLORS[isDark ? "dark" : "light"];

  // On narrow screens the grid scrolls sideways; start at the newest weeks.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const today = startOfDay(new Date());
  // First column starts on the Sunday (WEEKS - 1) weeks before this week's Sunday.
  const firstDay = addDays(today, -today.getDay() - (WEEKS - 1) * 7);

  const columns = [];
  const monthLabels = [];
  let lastMonth = -1;
  for (let w = 0; w < WEEKS; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(firstDay, w * 7 + d);
      col.push(date > today ? null : date);
    }
    columns.push(col);
    const first = col[0];
    if (first && first.getMonth() !== lastMonth) {
      monthLabels.push({ week: w, label: MONTHS[first.getMonth()] });
      lastMonth = first.getMonth();
    }
  }
  // The first column is usually a partial month; drop its label if the next
  // month starts right after it, otherwise the two labels overlap.
  if (monthLabels.length > 1 && monthLabels[1].week - monthLabels[0].week < 3) {
    monthLabels.shift();
  }

  const step = CELL + GAP;
  const gutter = 30;

  return (
    <div ref={scrollRef} className="overflow-x-auto pb-2">
      <div
        className="relative"
        style={{ width: gutter + WEEKS * step, paddingTop: 20 }}
      >
        {monthLabels.map(({ week, label }) => (
          <span
            key={week}
            className="absolute text-xs text-gray-600"
            style={{ left: gutter + week * step, top: 0 }}
          >
            {label}
          </span>
        ))}
        {["Mon", "Wed", "Fri"].map((name, i) => (
          <span
            key={name}
            className="absolute text-xs text-gray-600"
            style={{ left: 0, top: 20 + (1 + i * 2) * step - 1 }}
          >
            {name}
          </span>
        ))}
        <div className="flex" style={{ marginLeft: gutter, gap: GAP }}>
          {columns.map((col, w) => (
            <div key={w} className="flex flex-col" style={{ gap: GAP }}>
              {col.map((date, d) => {
                if (!date)
                  return <div key={d} style={{ width: CELL, height: CELL }} />;
                const count = counts[dayKey(date)] ?? 0;
                return (
                  <div
                    key={d}
                    data-testid="heatmap-cell"
                    data-date={dayKey(date)}
                    data-count={count}
                    title={`${count} solved on ${date.toDateString()}`}
                    style={{
                      width: CELL,
                      height: CELL,
                      borderRadius: 3,
                      backgroundColor: levelColors[levelFor(count)],
                      outline:
                        dayKey(date) === dayKey(today)
                          ? `1px solid ${isDark ? "#e2e8f0" : "#6b7280"}`
                          : "none",
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-xs text-gray-600">
        Less
        {levelColors.map((color) => (
          <span
            key={color}
            style={{
              width: CELL - 2,
              height: CELL - 2,
              borderRadius: 3,
              backgroundColor: color,
              display: "inline-block",
            }}
          />
        ))}
        More
      </div>
    </div>
  );
}

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-md shadow-gray-500/10">
      <div className="text-sm text-gray-600">{label}</div>
      <div className="mt-1 text-3xl font-bold text-gray-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-gray-600">{hint}</div>}
    </div>
  );
}

export function Progress() {
  const { email, progress, openDialog } = useProgress();

  const { counts, stats, byDifficulty, recent, solvedToday, yearTotal } =
    useMemo(() => {
      const today = startOfDay(new Date());
      const counts = {};
      for (const s of progress?.solves ?? []) {
        const key = dayKey(new Date(s.solved_at));
        counts[key] = (counts[key] ?? 0) + 1;
      }

      const solved = new Set(progress?.solved_problems ?? []);
      const byDifficulty = ["Easy", "Medium", "Hard"].map((level) => {
        const all = rows.filter((r) => r.difficulty === level);
        return {
          level,
          total: all.length,
          done: all.filter((r) => solved.has(r.number)).length,
        };
      });

      const recent = [...(progress?.solves ?? [])].reverse().slice(0, 8);
      const firstVisible = addDays(today, -today.getDay() - (WEEKS - 1) * 7);
      const yearTotal = Object.entries(counts)
        .filter(([key]) => key >= dayKey(firstVisible))
        .reduce((sum, [, n]) => sum + n, 0);

      return {
        counts,
        stats: computeStats(counts, today),
        byDifficulty,
        recent,
        solvedToday: counts[dayKey(today)] ?? 0,
        yearTotal,
      };
    }, [progress]);

  const solvedCount = progress?.solved_problems?.length ?? 0;
  const titleOf = (n) => rows.find((r) => r.number === n)?.title ?? "";
  const barColor = { Easy: "success", Medium: "primary", Hard: "error" };

  return (
    <>
      <div className="relative flex h-[40vh] content-center items-center justify-center pb-24 pt-16">
        <div className="absolute top-0 h-full w-full bg-[url('/img/blue_laptop.jpg')] bg-cover bg-center" />
        <div className="absolute top-0 h-full w-full bg-black/75 bg-cover bg-center" />
        <div className="max-w-8xl container relative mx-auto">
          <div className="ml-auto mr-auto w-full px-4 text-center lg:w-8/12">
            <Typography variant="h1" color="white">
              My Progress
            </Typography>
            {email && (
              <Typography color="white" className="mt-2 opacity-80">
                {email}
              </Typography>
            )}
          </div>
        </div>
      </div>
      <section className="relative bg-blue-gray-50/50 px-4 pb-16">
        <div className="container mx-auto -mt-20">
          {!email ? (
            <div className="relative rounded-3xl bg-white p-10 text-center shadow-xl shadow-gray-500/5">
              <Typography variant="h5" className="mb-2">
                Enter your email to start tracking
              </Typography>
              <p className="mb-6 text-gray-600">
                No login needed. Every problem you solve is saved under your
                email and shows up here.
              </p>
              <Button variant="contained" onClick={openDialog}>
                Enter email
              </Button>
            </div>
          ) : (
            <div className="relative space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard
                  label="Problems solved"
                  value={`${solvedCount} / ${NUM_PROBLEMS}`}
                />
                <StatCard
                  label="Current streak"
                  value={`${stats.current} day${stats.current === 1 ? "" : "s"}`}
                  hint={
                    solvedToday
                      ? `${solvedToday} solved today`
                      : "Solve one today to keep it going"
                  }
                />
                <StatCard
                  label="Longest streak"
                  value={`${stats.longest} day${stats.longest === 1 ? "" : "s"}`}
                />
                <StatCard label="Active days" value={stats.activeDays} />
              </div>

              <div className="rounded-3xl bg-white p-6 shadow-xl shadow-gray-500/5">
                <div className="mb-3 flex items-baseline justify-between">
                  <Typography variant="h6">
                    {yearTotal} solve{yearTotal === 1 ? "" : "s"} in the last
                    year
                  </Typography>
                  <span className="text-xs text-gray-600">
                    each problem + language counts once
                  </span>
                </div>
                <Heatmap counts={counts} />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl bg-white p-6 shadow-xl shadow-gray-500/5">
                  <Typography variant="h6" className="mb-4">
                    By difficulty
                  </Typography>
                  <div className="space-y-4">
                    {byDifficulty.map(({ level, total, done }) => (
                      <div key={level}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span>{level}</span>
                          <span className="text-gray-600">
                            {done} / {total}
                          </span>
                        </div>
                        <LinearProgress
                          variant="determinate"
                          color={barColor[level]}
                          value={total ? (done / total) * 100 : 0}
                          sx={{ height: 8, borderRadius: 4 }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl bg-white p-6 shadow-xl shadow-gray-500/5">
                  <Typography variant="h6" className="mb-4">
                    Recently solved
                  </Typography>
                  {recent.length === 0 ? (
                    <p className="text-sm text-gray-600">
                      Nothing yet.{" "}
                      <Link to="/questions" className="text-blue-600 underline">
                        Pick a problem
                      </Link>{" "}
                      and run a correct solution.
                    </p>
                  ) : (
                    <ul className="divide-y divide-gray-100 text-sm">
                      {recent.map((s) => (
                        <li
                          key={`${s.problem}-${s.language}`}
                          className="flex items-center justify-between py-2"
                        >
                          <Link
                            to={`/ide/${s.problem}`}
                            className="text-blue-700 hover:underline"
                          >
                            {s.problem}. {titleOf(s.problem)}
                          </Link>
                          <span className="text-gray-600">
                            {s.language} ·{" "}
                            {new Date(s.solved_at).toLocaleDateString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
      <div className="bg-blue-gray-50/50">
        <Footer />
      </div>
    </>
  );
}

export default Progress;
