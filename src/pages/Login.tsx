import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import EvaIcon from "../components/EvaIcon";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((s) => s.login);
  const nav = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try { await login(username, password); nav("/"); }
    catch (e: any) { setErr(e.response?.data?.error || "Login failed"); }
    finally { setLoading(false); }
  };

  return (
    <div className="h-screen w-screen grid lg:grid-cols-[1.1fr_0.9fr] overflow-hidden bg-[#f0fdf4] dark:bg-[#020c07]">
      <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-emerald-950 via-green-800 to-teal-700 text-white relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-[420px] w-[420px] rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-[520px] w-[520px] rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.04]" style={{backgroundImage:"radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize:"24px 24px"}} />
        <div className="relative">
          <div className="inline-flex items-center gap-3 bg-white/10 rounded-2xl px-4 py-2.5 border border-white/15 backdrop-blur">
            <div className="h-9 w-9 rounded-xl bg-white text-emerald-700 flex items-center justify-center shadow"><EvaIcon name="briefcase-outline" width={18} height={18} fill="#047857" /></div>
            <div className="text-left">
              <div className="text-xs font-extrabold tracking-[0.14em]">RAC GOKARNESHWOR</div>
              <div className="text-[11px] tracking-[0.18em] opacity-80">DISTRICT 3292 • ESTD 3 SEPT 2025</div>
            </div>
          </div>
          <h1 className="mt-10 text-[38px] font-extrabold leading-[1.1] tracking-tight max-w-[540px]">Club finance, beautifully tracked. Export that matches your paper ledger.</h1>
          <div className="mt-6 flex gap-2">
            <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold">✓ Audit-ready Excel</span>
            <span className="px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold">✓ Members Dues</span>
          </div>
        </div>

      </div>

      <div className="flex items-center justify-center p-6 md:p-8 bg-[#f0fdf4] dark:bg-[#020c07] overflow-y-auto">
        <form onSubmit={submit} className="w-full max-w-[420px] bg-paper dark:bg-[#0a1a12] rounded-[24px] shadow-sm border border-emerald-100 dark:border-emerald-900/30 p-8">
          <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm"><EvaIcon name="briefcase-outline" width={20} height={20} fill="white" /></div>
          <h2 className="mt-4 text-2xl font-extrabold text-ink dark:text-paper tracking-tight">Welcome back</h2>
          <p className="text-sm text-ink/60 dark:text-paper/60">Sign in to RAC Gokarneshwor Finance</p>

          {err && <div className="mt-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-3 py-2.5 rounded-xl text-sm">{err}</div>}

          <label className="block mt-6 text-sm font-semibold text-slate-700 dark:text-slate-300">Username
            <input className="mt-1.5 w-full border border-slate-200 dark:border-emerald-900/30 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:ring-4 focus:ring-emerald-100 dark:focus:ring-emerald-900/20 focus:border-emerald-500 outline-none px-3.5 py-3 rounded-xl transition dark:text-white" placeholder="treasurer" value={username} onChange={(e)=>setUsername(e.target.value)} />
          </label>
          <label className="block mt-4 text-sm font-semibold text-slate-700 dark:text-slate-300">Password
            <input type="password" className="mt-1.5 w-full border border-slate-200 dark:border-emerald-900/30 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:ring-4 focus:ring-emerald-100 dark:focus:ring-emerald-900/20 focus:border-emerald-500 outline-none px-3.5 py-3 rounded-xl transition dark:text-white" placeholder="••••••••" value={password} onChange={(e)=>setPassword(e.target.value)} />
          </label>

          <button disabled={loading} className="mt-6 w-full bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-60">
            {loading ? <span className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><EvaIcon name="log-in-outline" width={18} height={18} fill="white" /> Sign in</>}
          </button>

          <p className="mt-4 text-center text-xs text-slate-400 dark:text-slate-500">Protected • JWT • Role-based (Admin / Editor / Viewer)</p>
        </form>
      </div>
    </div>
  );
}
