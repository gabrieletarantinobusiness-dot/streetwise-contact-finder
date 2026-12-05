import { Link } from "@tanstack/react-router";
import { Crosshair, KanbanSquare, LayoutTemplate, MessageSquareQuote, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useCrm } from "@/lib/crm-store";

const NAV = [
  { to: "/", label: "Lead Finder", icon: Crosshair },
  { to: "/crm", label: "CRM", icon: KanbanSquare },
  { to: "/studio", label: "Studio", icon: LayoutTemplate },
  { to: "/script", label: "Script", icon: MessageSquareQuote },
] as const;

export function AppHeader() {
  const [dark, setDark] = useState(false);
  const crm = useCrm();
  useEffect(() => {
    setDark(localStorage.getItem("theme") === "dark");
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  const toggle = () => {
    localStorage.setItem("theme", dark ? "light" : "dark");
    setDark(!dark);
  };

  return (
    <>
      <header className="sticky top-0 z-[1000] border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-glow">
              <Crosshair className="h-4 w-4" />
            </span>
            LeadHunter
          </Link>
          <nav className="ml-4 hidden gap-1 md:flex">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: true }}
                className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                activeProps={{ className: "!bg-accent !text-accent-foreground" }}
              >
                <n.icon className="h-4 w-4" />
                {n.label}
                {n.to === "/crm" && crm.length > 0 && (
                  <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{crm.length}</span>
                )}
              </Link>
            ))}
          </nav>
          <button
            onClick={toggle}
            aria-label="Cambia tema"
            className="ml-auto grid h-9 w-9 place-items-center rounded-lg border bg-card transition-colors hover:bg-muted"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-[1000] grid grid-cols-4 border-t bg-background/95 backdrop-blur md:hidden">
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            activeOptions={{ exact: true }}
            className="flex flex-col items-center gap-0.5 py-2 text-xs text-muted-foreground"
            activeProps={{ className: "!text-primary" }}
          >
            <n.icon className="h-5 w-5" />
            {n.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
