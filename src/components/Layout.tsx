import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuthStore } from "../stores/authStore";
import EvaIcon from "./EvaIcon";
import { useInactivityLogout } from "../hooks/useInactivityLogout";

type NavChild = { to: string; label: string; icon: string; roles?: string[] };
type NavItem = {
  to?: string;
  label: string;
  icon: string;
  roles: string[];
  end?: boolean;
  eyebrow?: string;
  children?: NavChild[];
};

const navItems: NavItem[] = [
  { to: "/", label: "Dashboard", icon: "grid-outline", roles: ["admin","editor","viewer"], end: true, eyebrow: "OVERVIEW" },
  { to: "/transactions/add", label: "Add Transaction", icon: "plus-circle-outline", roles: ["admin","editor"], eyebrow: "RECORD" },
  { to: "/transactions", label: "View Records", icon: "list-outline", roles: ["admin","editor","viewer"], end: true, eyebrow: "LEDGER" },
  {
    label: "Members",
    icon: "people-outline",
    eyebrow: "ROSTER",
    roles: ["admin","editor","viewer"],
    to: "/members",
    children: [
      { to: "/members", label: "Members List", icon: "list-outline", roles: ["admin", "editor", "viewer"] },
      { to: "/member-dues", label: "Members Dues", icon: "people-outline", roles: ["admin", "editor"] },
    ],
  },
  { to: "/history", label: "History", icon: "clock-outline", roles: ["admin","editor","viewer"], eyebrow: "AUDIT" },
  { to: "/reports", label: "Monthly Report", icon: "bar-chart-outline", roles: ["admin","editor","viewer"], eyebrow: "REPORT" },
  { to: "/admin/users", label: "Manage Users", icon: "people-outline", roles: ["admin"], eyebrow: "ADMIN" },
  { to: "/admin/categories", label: "Manage Categories", icon: "pricetags-outline", roles: ["admin"], eyebrow: "ADMIN" },
  { to: "/settings", label: "Settings", icon: "settings-2-outline", roles: ["admin","editor","viewer"], eyebrow: "CONFIG" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthStore();
  const nav = useNavigate();
  const role = user?.role;
  const loc = useLocation();
  const inactivityModal = useInactivityLogout();
  const [theme, setTheme] = useState<"light"|"dark">(()=> (localStorage.getItem("theme") as any) || (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  useEffect(()=>{
    document.documentElement.classList.toggle("dark", theme==="dark");
    localStorage.setItem("theme", theme);
  },[theme]);

  useEffect(()=>{
    setOpenMenu(curr => {
      if (!curr) return curr;
      const membersItem = navItems.find(i => i.children);
      const inSection = membersItem?.children?.some(c => loc.pathname === c.to);
      return inSection ? curr : null;
    });
  },[loc.pathname]);

  return (
    <div className="h-[100dvh] w-screen flex overflow-hidden bg-paper dark:bg-[#050A08]">
      {mobileOpen && <div className="fixed inset-0 bg-ink/30 backdrop-blur-sm z-30 lg:hidden" onClick={()=>setMobileOpen(false)} />}

      {/* Ledger spine */}
      <aside className={`w-[88px] lg:w-[296px] shrink-0 bg-forest dark:bg-[#0a1a12] flex flex-col h-[100dvh] overflow-hidden z-40 transition-transform duration-300 border-r border-forest/20 dark:border-white/5 ${mobileOpen ? "translate-x-0 fixed inset-y-0 left-0" : "-translate-x-full fixed inset-y-0 left-0 lg:translate-x-0 lg:static"}`}>
        <div className="px-4 lg:px-6 pt-7 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-paper text-forest flex items-center justify-center shadow-sm ring-1 ring-white/10 shrink-0">
              <EvaIcon name="award-outline" width={20} height={20} fill="#0E3B2E" animation="pulse" />
            </div>
            <div className="hidden lg:block min-w-0">
              <h1 className="font-display text-[13px] font-bold tracking-[0.14em] text-white leading-none">RAC GOKARNESHWOR</h1>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-gold">CLUB FINANCE</p>
            </div>
            <button className="lg:hidden ml-auto h-8 w-8 grid place-items-center rounded-lg bg-white/10 text-white" onClick={()=>setMobileOpen(false)}>
              <EvaIcon name="close-outline" width={18} height={18} fill="white" />
            </button>
          </div>
          <div className="hidden lg:flex mt-4 items-center gap-2 text-[11px] font-semibold text-white/80 bg-white/10 border border-white/10 px-3 py-1.5 rounded-full">
            <span className="h-1.5 w-1.5 rounded-full bg-gold animate-pulse" /> District 3292 • Chartered 3 Sept 2025
          </div>
          <div className="lg:hidden mt-4 text-[10px] tracking-widest text-white/60 font-bold">DIST 3292</div>
        </div>

        <nav className="flex-1 px-2 lg:px-3 py-4 space-y-1 overflow-y-auto no-scrollbar">
          <p className="hidden lg:block px-3 pb-2 text-[10px] font-bold tracking-[0.14em] text-white/40">MENU</p>
          {navItems
            .filter(i=> !role || i.roles.includes(role))
            .map(i=> i.children ? {...i, children: i.children.filter(c=> !role || !c.roles || c.roles.includes(role))} : i)
            .filter(i=> !i.children || i.children.length>0)
            .map(item => {
            if (item.children) {
              const subOpen = openMenu === item.label;
              const parentActive = item.children.some(c => loc.pathname === c.to);
              return (
                <div key={item.label}>
                  <button
                    type="button"
                    onClick={()=> setOpenMenu(subOpen ? null : item.label)}
                    className={`flex items-center gap-3 w-full text-left px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${parentActive ? "bg-paper text-forest shadow-sm" : "text-white/70 hover:bg-white/10 hover:text-white"}`}
                  >
                    <span className="shrink-0 opacity-90"><EvaIcon name={item.icon} width={18} height={18} fill="currentColor" animation="zoom" /></span>
                    <span className="hidden lg:inline truncate">{item.label}</span>
                    <span className="hidden lg:inline ml-auto text-[10px] tracking-widest opacity-50">{item.eyebrow}</span>
                    <EvaIcon name="chevron-down-outline" width={14} height={14} className={`hidden lg:inline ml-1 transition-transform ${subOpen ? "rotate-180" : ""}`} />
                  </button>
                  <div className={`${subOpen ? "block" : "hidden"} pl-9 mt-1 space-y-1`}>
                    {item.children.map(child => (
                      <NavLink
                        key={child.to}
                        to={child.to}
                        onClick={()=>setMobileOpen(false)}
                        className={({isActive})=> `flex items-center gap-2 px-3 py-2 rounded-lg text-[12.5px] font-medium transition-all ${isActive ? "bg-paper text-forest shadow-sm" : "text-white/60 hover:bg-white/10 hover:text-white"}`}
                      >
                        <EvaIcon name={child.icon} width={15} height={15} fill="currentColor" />
                        <span className="hidden lg:inline truncate">{child.label}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to!}
                end={item.end as any}
                onClick={()=>setMobileOpen(false)}
                className={({isActive})=> `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${isActive ? "bg-paper text-forest shadow-sm" : "text-white/70 hover:bg-white/10 hover:text-white"}`}
              >
                <span className="shrink-0 opacity-90 group-hover:scale-110 transition-transform"><EvaIcon name={item.icon} width={18} height={18} fill="currentColor" animation="zoom" /></span>
                <span className="hidden lg:inline truncate">{item.label}</span>
                <span className="hidden lg:inline ml-auto text-[10px] tracking-widest opacity-50">{item.eyebrow}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 lg:p-4 shrink-0">
          <div className="bg-white/10 backdrop-blur rounded-[20px] p-3 lg:p-4 text-white border border-white/10">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gold text-forest flex items-center justify-center text-sm font-bold shadow shrink-0">
                {user?.full_name?.[0] || "T"}
              </div>
              <div className="hidden lg:block min-w-0">
                <div className="text-sm font-bold leading-none truncate">{user?.full_name}</div>
                <div className="text-xs text-white/70 truncate">@{user?.username} • {role}</div>
              </div>
            </div>
            <button onClick={() => { logout(); nav("/login"); }} className="mt-3 w-full hidden lg:flex items-center justify-center gap-2 bg-paper text-forest text-sm font-bold py-2.5 rounded-xl hover:bg-white transition stamp">
              <EvaIcon name="log-out-outline" width={16} height={16} fill="#0E3B2E" /> Log out
            </button>
            <button onClick={() => { logout(); nav("/login"); }} className="mt-3 w-full lg:hidden grid place-items-center bg-paper text-forest p-2.5 rounded-xl">
              <EvaIcon name="log-out-outline" width={18} height={18} fill="#0E3B2E" />
            </button>
          </div>
          <p className="hidden lg:block mt-3 text-center text-[10px] tracking-widest font-semibold text-white/30">© 2025 RAC GOKARNESHWOR</p>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col h-[100dvh] overflow-hidden bg-paper dark:bg-[#050A08]">
        {/* Letterhead header - the thesis */}
        <header className="shrink-0 bg-paper/80 dark:bg-[#0a1a12]/80 backdrop-blur-xl border-b border-forest/10 dark:border-white/5 sticky top-0 z-20">
          <div className="h-[2px] bg-gradient-to-r from-forest via-gold to-brick" />
          <div className="flex items-center justify-between px-4 md:px-6 lg:px-8 h-[64px]">
            <div className="flex items-center gap-3 min-w-0">
              <button className="lg:hidden h-9 w-9 grid place-items-center rounded-xl bg-white dark:bg-[#0a1a12] border border-forest/10 dark:border-white/10 shadow-sm" onClick={()=>setMobileOpen(true)}>
                <EvaIcon name="menu-outline" width={18} height={18} />
              </button>
              <div className="hidden md:flex h-8 w-8 rounded-lg bg-forest text-paper items-center justify-center">
                <EvaIcon name="grid-outline" width={16} height={16} fill="#F9FAFB" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-[15px] font-bold text-ink dark:text-paper leading-none">Treasurer’s Ledger</div>
                <div className="hidden sm:block text-xs text-moss font-medium">Welcome back, <span className="font-bold text-ink dark:text-paper">{user?.full_name?.split(" ")[0]}</span> • FY 2025–26</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden md:flex items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded-full bg-forest text-paper">DIST 3292</span>
                <span className="px-2.5 py-1 rounded-full bg-paper border border-forest/10 text-forest">ID 8827606</span>
              </div>
              <button
                onClick={()=> setTheme(theme==="dark"?"light":"dark")}
                className="h-9 w-9 grid place-items-center rounded-xl bg-white dark:bg-[#0a1a12] border border-forest/10 dark:border-white/10 shadow-sm hover:shadow transition"
                title="Toggle theme"
              >
                <EvaIcon name={theme==="dark" ? "sun-outline" : "moon-outline"} width={18} height={18} />
              </button>
            </div>
          </div>
          <div className="h-px bg-forest/10 dark:bg-white/5" />
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 lg:p-8 lokta">
          <div className="max-w-[1440px] mx-auto w-full pb-8">
            {children}
          </div>
        </main>
      </div>
      {inactivityModal}
    </div>
  );
}
