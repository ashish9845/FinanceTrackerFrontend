import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import EvaIcon from "../components/EvaIcon";
import { TableShimmer } from "../components/Shimmer";
import { useToastStore } from "../components/Toast";
import Dropdown from "../components/Dropdown";

export default function AdminUsers(){
  const me = useAuthStore(s=>s.user);
  const [users,setUsers]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [fullName,setFullName]=useState("");
  const [username,setUsername]=useState("");
  const [password,setPassword]=useState("");
  const [role,setRole]=useState("viewer");
  const push = useToastStore(s=>s.push);

  const load=()=> {
    setLoading(true);
    api.get("/users").then(r=>setUsers(r.data)).catch(()=>push("Failed to load users","error")).finally(()=>setLoading(false));
  };
  useEffect(()=>{ load(); },[]);

  const create=async(e:React.FormEvent)=>{
    e.preventDefault();
    setSaving(true);
    try{
      await api.post("/users",{ username, password, fullName, role });
      push("User created","success");
      setFullName(""); setUsername(""); setPassword("");
      load();
    } catch(err:any){ push(err.response?.data?.error||"Create failed","error"); }
    finally{ setSaving(false); }
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-ink dark:text-paper">Manage Users</h2>
        <p className="text-sm text-ink/60 dark:text-paper/60">Create accounts and assign roles — you stay in control</p>
      </div>

      <form onSubmit={create} className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-5">
        <div className="flex items-center gap-2 font-bold text-ink dark:text-paper mb-3"><EvaIcon name="person-add-outline" width={18} height={18} /> Create user</div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input placeholder="Full name" value={fullName} onChange={e=>setFullName(e.target.value)} className="border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
          <input placeholder="Username" value={username} onChange={e=>setUsername(e.target.value)} className="border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
          <input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} className="border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
          <Dropdown value={role} onChange={e=>setRole(e.target.value)}><option value="viewer">Viewer — view only</option><option value="editor">Editor — add/edit</option><option value="admin">Admin — full control</option></Dropdown>
        </div>
        <button disabled={saving} className="mt-3 w-full md:w-auto bg-emerald-600 dark:bg-emerald-600 dark:text-white hover:bg-black dark:hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
          {saving ? <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <EvaIcon name="person-add-outline" width={16} height={16} fill="currentColor" />} {saving ? "Creating..." : "Create User"}
        </button>
      </form>

      {loading ? <TableShimmer rows={5} /> : (
      <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300"><tr><th className="text-left p-3 font-semibold">User</th><th className="text-left p-3 font-semibold">Role</th><th className="p-3 font-semibold">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u:any)=>(
              <tr key={u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/60">
                <td className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-gradient-to-br from-emerald-600 to-teal-600 text-white grid place-items-center font-bold text-sm">{u.full_name[0]}</div>
                    <div><div className="font-semibold text-ink dark:text-paper">{u.full_name}</div><div className="text-xs text-ink/60 dark:text-paper/60">@{u.username}</div></div>
                  </div>
                </td>
                <td className="p-3"><span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${u.role==='admin'?'bg-emerald-600 dark:bg-emerald-600 text-white dark:text-slate-900 border-slate-900 dark:border-white':u.role==='editor'?'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800':'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'}`}>{u.role}</span></td>
                <td className="p-3">
                  {u.id===me?.id ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 dark:bg-emerald-600 text-white dark:text-slate-900 rounded-lg text-xs font-bold"><EvaIcon name="award-outline" width={12} height={12} fill="currentColor" /> You — Admin (locked)</span>
                  ) : (
                  <div className="flex flex-wrap gap-1.5">
                    <Dropdown value={u.role} onChange={async e=>{ try{ await api.patch(`/users/${u.id}/role`,{role:(e.target as HTMLSelectElement).value}); push("Role updated","success"); load(); } catch(err:any){ push(err.response?.data?.error||"Failed","error") } }} size="compact" className="w-28 text-xs"><option value="viewer">viewer</option><option value="editor">editor</option><option value="admin">admin</option></Dropdown>
                    <button onClick={async()=>{ const pw=prompt("New password"); if(pw) { try{ await api.post(`/users/${u.id}/reset-password`,{newPassword:pw}); push("Password reset","success"); } catch{ push("Reset failed","error"); } } }} className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 dark:text-white">Reset PW</button>
                    <button onClick={async()=>{ if(confirm("Delete user?")) { try{ await api.delete(`/users/${u.id}`); push("Deleted","success"); load(); } catch(err:any){ push(err.response?.data?.error||"Delete failed","error"); } } }} className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-red-200 dark:border-red-800 text-red-600 rounded-lg text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-900/20">Delete</button>
                  </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}
