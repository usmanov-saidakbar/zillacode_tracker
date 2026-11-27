import { Typography } from "@material-tailwind/react";
import { Footer } from "@/widgets/layout";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { useNavigate } from "react-router-dom";
import { useProgress } from "@/progress/progress-context";
import { useThemeMode } from "@/theme/theme-context";
import { rows, NUM_PROBLEMS } from "@/data/problems";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from "@mui/material";


export function Questions() {
  const navigate = useNavigate();
  const { email, isSolved, solvedSet } = useProgress();
  const { isDark } = useThemeMode();
  // MUI's grey[...] shades do not flip with the theme, so pick row colours per mode.
  const tone = isDark
    ? { head: "#334155", odd: "#1e293b", even: "#243247", hover: "#334155" }
    : { head: "grey.400", odd: "grey.100", even: "grey.200", hover: "grey.300" };

  return (
    <>
      <div className="relative flex h-[60vh] content-center items-center justify-center pb-32 pt-16">
        <div className="absolute top-0 h-full w-full bg-[url('/img/blue_laptop.jpg')] bg-cover bg-center" />
        <div className="absolute top-0 h-full w-full bg-black/75 bg-cover bg-center" />
        <div className="max-w-8xl container relative mx-auto">
          <div className="flex flex-wrap items-center">
            <div className="ml-auto mr-auto w-full px-4 text-center lg:w-8/12">
              <Typography variant="h1" color="white">
                Coding Questions
              </Typography>
            </div>
          </div>
        </div>
      </div>
      <section className="relative bg-blue-gray-50/50 px-4 py-16">
        <div className="container mx-auto">
          <div className="relative -mt-64 mb-6 flex w-full min-w-0 flex-col break-words rounded-3xl bg-white shadow-xl shadow-gray-500/5">
            <TableContainer component={Paper} sx={{ borderRadius: 5 }}>
              <Table sx={{ minWidth: 650 }} aria-label="simple table">
                <TableHead sx={{ bgcolor: tone.head }}>
                  <TableRow className="cursor-default">
                    <TableCell align="center" sx={{ width: 70 }}>
                      {email ? `${solvedSet.size}/${NUM_PROBLEMS}` : "Status"}
                    </TableCell>
                    <TableCell>Number</TableCell>
                    <TableCell align="left">Title</TableCell>
                    <TableCell align="right">Industry</TableCell>
                    <TableCell align="right">Topics</TableCell>
                    <TableCell align="right">Difficulty</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row, i) => (
                    <TableRow
                      key={row.number}
                      className="cursor-pointer"
                      onClick={() => {
                        navigate(`/ide/${row.number}`);
                      }}
                      sx={{
                        "&:last-child td, &:last-child th": { border: 0 },
                        "&:nth-of-type(odd)": {
                          bgcolor: tone.odd,
                          "&:hover": { bgcolor: tone.hover },
                        },
                        "&:nth-of-type(even)": {
                          bgcolor: tone.even,
                          "&:hover": { bgcolor: tone.hover },
                        },
                      }}
                    >
                      <TableCell align="center">
                        {isSolved(row.number) && (
                          <CheckCircleIcon
                            titleAccess="Solved"
                            data-testid={`solved-${row.number}`}
                            sx={{ color: "success.main" }}
                          />
                        )}
                      </TableCell>
                      <TableCell>{row.number}</TableCell>
                      <TableCell align="left">{row.title}</TableCell>
                      <TableCell align="right">{row.industry}</TableCell>
                      <TableCell align="right">
                        <div className="flex items-center justify-end space-x-2">
                          {row.topics.map((topic, i) => (
                            <div
                              key={i}
                              className="inline-flex items-center rounded-full bg-gray-400 px-4 py-2 dark:bg-blue-gray-700 dark:text-white"
                            >
                              {topic.topic}
                            </div>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell align="right">
                        <div
                          className={`inline-flex items-center rounded-full px-4 py-2 ${
                            row.difficulty === "Easy"
                              ? "bg-green-400 dark:bg-green-800 dark:text-white"
                              : row.difficulty === "Medium"
                                ? "bg-blue-400 dark:bg-blue-800 dark:text-white"
                                : row.difficulty === "Hard"
                                  ? "bg-red-400 dark:bg-red-800 dark:text-white"
                                  : ""
                          }`}
                        >
                          {row.difficulty}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </div>
        </div>
      </section>
      <div className="bg-blue-gray-50/50">
        <Footer />
      </div>
    </>
  );
}

export default Questions;
