import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import EvaIcon from "../components/EvaIcon";
import { useToastStore } from "../components/Toast";

export default function Settings(){
  const { user } = useAuthStore();
  const [cur,setCur]=useState(""); const [n1,setN1]=useState(""); const [n2,setN2]=useState("");
  const [savingPw,setSavingPw]=useState(false);
  const [savingSettings,setSavingSettings]=useState(false);
  const [s,setS]=useState<any>(null);
  const isAdmin=user?.role==="admin";
  const push = useToastStore(s=>s.push);

  useEffect(()=>{ if(isAdmin) api.get("/settings").then(r=>setS(r.data)).catch(()=>push("Failed to load settings","error")); },[isAdmin]);

  const changePw=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(n1!==n2) return push("Passwords mismatch","error");
    setSavingPw(true);
    try{ await api.patch("/auth/change-password",{currentPassword:cur,newPassword:n1}); push("Password changed","success"); setCur(""); setN1(""); setN2(""); }
    catch(err:any){ push(err.response?.data?.error||"Failed","error"); }
    finally{ setSavingPw(false); }
  };
  const saveSettings=async(e:React.FormEvent)=>{
    e.preventDefault();
    setSavingSettings(true);
    try{ await api.put("/settings", s); push("Settings saved — next Excel will use new header/signatures","success"); }
    catch{ push("Save failed","error"); }
    finally{ setSavingSettings(false); }
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-ink dark:text-paper">Settings</h2>
        <p className="text-sm text-ink/60 dark:text-paper/60">Manage your account and club ledger header</p>
      </div>

      <form onSubmit={changePw} className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-6">
        <div className="flex items-center gap-2 font-bold text-ink dark:text-paper mb-4"><EvaIcon name="lock-outline" width={18} height={18} /> Change My Password</div>
        <div className="space-y-3">
          <input type="password" placeholder="Current password" value={cur} onChange={e=>setCur(e.target.value)} className="w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] rounded-xl px-3.5 py-3 outline-none dark:text-white" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input type="password" placeholder="New password" value={n1} onChange={e=>setN1(e.target.value)} className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] rounded-xl px-3.5 py-3 outline-none dark:text-white" />
            <input type="password" placeholder="Repeat new password" value={n2} onChange={e=>setN2(e.target.value)} className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] rounded-xl px-3.5 py-3 outline-none dark:text-white" />
          </div>
        </div>
        <button disabled={savingPw} className="mt-4 bg-emerald-600 dark:bg-emerald-600 dark:text-white hover:bg-black dark:hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 disabled:opacity-60">
          {savingPw ? <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <EvaIcon name="checkmark-outline" width={16} height={16} fill="currentColor" />} {savingPw?"Updating...":"Update Password"}
        </button>
      </form>

      {isAdmin && s && (
        <form onSubmit={saveSettings} className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-6">
          <div className="flex items-center gap-2 font-bold text-ink dark:text-paper mb-1"><EvaIcon name="briefcase-outline" width={18} height={18} /> Club Header & Signatures <span className="ml-auto text-xs bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 px-2.5 py-1 rounded-full">For Excel</span></div>
          <p className="text-xs text-ink/60 dark:text-paper/60 mb-4">These appear at the top and bottom of every exported ledger.</p>
          <div className="grid grid-cols-1 gap-3">
            <input value={s.club_name} onChange={e=>setS({...s, club_name:e.target.value})} placeholder="Club name" className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] rounded-xl px-3.5 py-3 outline-none dark:text-white" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input value={s.district} onChange={e=>setS({...s, district:e.target.value})} placeholder="District" className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
              <input value={s.club_id} onChange={e=>setS({...s, club_id:e.target.value})} placeholder="Club ID" className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
            </div>
            <input value={s.chartered_on} onChange={e=>setS({...s, chartered_on:e.target.value})} placeholder="Chartered On" className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input value={s.verified_by_name} onChange={e=>setS({...s, verified_by_name:e.target.value})} placeholder="Verified by name (e.g., Rtr. Aashish Dahal)" className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
              <input value={s.approved_by_name} onChange={e=>setS({...s, approved_by_name:e.target.value})} placeholder="Approved by name (e.g., Hari Sharnam)" className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
              <input value={s.verified_by_position} onChange={e=>setS({...s, verified_by_position:e.target.value})} placeholder="Verified position (Treasurer)" className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
              <input value={s.approved_by_position} onChange={e=>setS({...s, approved_by_position:e.target.value})} placeholder="Approved position (President)" className="border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
            </div>
          </div>
          <button disabled={savingSettings} className="mt-4 inline-flex items-center gap-2 bg-emerald-600 dark:bg-emerald-600 dark:text-white hover:bg-black dark:hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-60">
            {savingSettings ? <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <EvaIcon name="save-outline" width={16} height={16} fill="currentColor" />} {savingSettings?"Saving...":"Save Settings"}
          </button>
        </form>
      )}
    </div>
  );
}
