import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Bars3Icon,
  XMarkIcon,
  SunIcon,
  MoonIcon,
} from "@heroicons/react/24/outline";
import { useProgress } from "@/progress/progress-context";
import { useThemeMode } from "@/theme/theme-context";
import {
  Navbar as MTNavbar,
  MobileNav,
  Typography,
  IconButton,
} from "@material-tailwind/react";

export function Navbar() {
  const [openNav, setOpenNav] = useState(false);
  const { email, openDialog } = useProgress();
  const { isDark, toggle } = useThemeMode();

  useEffect(() => {
    window.addEventListener(
      "resize",
      () => window.innerWidth >= 960 && setOpenNav(false),
    );
  }, []);

  const unauthenticatedRoutes = (
    <>
      <li>
        <Link to="/home" className="flex items-center gap-1 p-1 font-normal">
          Home
        </Link>
      </li>
      <li>
        <Link
          to="/questions"
          className="flex items-center gap-1 p-1 font-normal"
        >
          Coding Questions
        </Link>
      </li>
      <li>
        <Link
          to="/progress"
          className="flex items-center gap-1 p-1 font-normal"
        >
          My Progress
        </Link>
      </li>
      <li>
        <button
          type="button"
          onClick={() => {
            setOpenNav(false);
            openDialog();
          }}
          title={email ? "Switch account" : "Enter your email to track progress"}
          className="flex max-w-[16rem] items-center gap-1 truncate rounded-full border border-current px-3 py-1 text-sm font-normal"
        >
          {email || "Track progress"}
        </button>
      </li>
      <li>
        <button
          type="button"
          onClick={toggle}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          data-testid="theme-toggle"
          className="flex items-center rounded-full border border-current p-1.5"
        >
          {isDark ? (
            <SunIcon strokeWidth={2} className="h-4 w-4" />
          ) : (
            <MoonIcon strokeWidth={2} className="h-4 w-4" />
          )}
        </button>
      </li>
    </>
  );

  const navList = (
    <ul className="mb-4 mt-2 flex flex-col gap-2 text-inherit lg:mb-0 lg:mt-0 lg:flex-row lg:items-center lg:gap-6">
      {unauthenticatedRoutes}
    </ul>
  );

  return (
    <MTNavbar color="transparent" className="p-3">
      <div className="container mx-auto flex items-center justify-between text-white">
        <Link to="/">
          <Typography className="ml-2 mr-4 cursor-pointer py-1.5 font-bold">
            Zillacode
          </Typography>
        </Link>
        <div className="hidden lg:block">{navList}</div>
        <div className="hidden gap-2 lg:flex"></div>
        <IconButton
          variant="text"
          size="sm"
          color="white"
          className="ml-auto text-inherit hover:bg-transparent focus:bg-transparent active:bg-transparent lg:hidden"
          onClick={() => setOpenNav(!openNav)}
        >
          {openNav ? (
            <XMarkIcon strokeWidth={2} className="h-6 w-6" />
          ) : (
            <Bars3Icon strokeWidth={2} className="h-6 w-6" />
          )}
        </IconButton>
      </div>
      <MobileNav
        className="rounded-xl bg-white px-4 pb-4 pt-2 text-blue-gray-900"
        open={openNav}
      >
        <div className="container mx-auto">{navList}</div>
      </MobileNav>
    </MTNavbar>
  );
}

Navbar.displayName = "/src/widgets/layout/navbar.jsx";

export default Navbar;
