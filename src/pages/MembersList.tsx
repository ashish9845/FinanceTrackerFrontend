import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import { useToastStore } from "../components/Toast";
import EvaIcon from "../components/EvaIcon";
import Dropdown from "../components/Dropdown";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function colorFor(name: string): string {
  const palette = [
    "bg-emerald-600", "bg-teal-600", "bg-cyan-600", "bg-sky-600", "bg-indigo-600",
    "bg-violet-600", "bg-fuchsia-600", "bg-rose-600", "bg-orange-600", "bg-amber-600",
  ];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

export default function MembersList() {
  const { user } = useAuthStore();
  const canEdit = user?.role === "admin" || user?.role === "editor";
  const push = useToastStore(s => s.push);

  const [members, setMembers] = useState<{ id: number; name: string; year: number; status: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [year, setYear] = useState("2026");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: number; name: string; year: number; status: string } | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [statusInput, setStatusInput] = useState<"Active" | "Inactive">("Active");
  const [yearInput, setYearInput] = useState("2026");
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    const q = year === "All" ? "" : `?year=${year}`;
    api.get(`/members${q}`).then(r => setMembers(Array.isArray(r.data) ? r.data : [])).catch(() => push("Failed to load members", "error")).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [year]);

  const openAdd = () => { setEditing(null); setNameInput(""); setStatusInput("Active"); setYearInput(year !== "All" ? year : "2026"); setModalOpen(true); };
  const openEdit = (m: { id: number; name: string; year: number; status: string }) => { setEditing(m); setNameInput(m.name); setStatusInput((m.status as "Active" | "Inactive") || "Active"); setYearInput(String(m.year)); setModalOpen(true); };

  const save = async () => {
    const name = nameInput.trim();
    if (!name) return push("Name is required", "error");
    setSaving(true);
    try {
      const y = Number(yearInput);
      if (editing) {
        await api.put(`/members/${editing.id}`, { name, year: y, status: statusInput });
        push("Member updated", "success");
      } else {
        await api.post("/members", { name, year: y, status: statusInput });
        push("Member added", "success");
      }
      setModalOpen(false);
      load();
    } catch (e: any) {
      push(e.response?.data?.error || "Save failed", "error");
    } finally { setSaving(false); }
  };

  const remove = async (m: { id: number; name: string }) => {
    if (!confirm(`Remove "${m.name}" from the member list?`)) return;
    try {
      await api.delete(`/members/${m.id}`);
      push("Member removed", "success");
      load();
    } catch (e: any) {
      push(e.response?.data?.error || "Delete failed", "error");
    }
  };

  const filtered = members.filter(m => (m.name || "").toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-ink dark:text-paper flex items-center gap-2"><EvaIcon name="people-outline" width={22} height={22} /> Members List</h2>
          <p className="text-sm text-ink/60 dark:text-paper/60">Active Rotaract club members — {members.length} {year === "All" ? "total" : `in ${year}`}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Dropdown value={year} onChange={e => setYear(e.target.value)} size="compact" className="w-32">
            <option>All</option><option>2024</option><option>2025</option><option>2026</option><option>2027</option><option>2028</option>
          </Dropdown>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><EvaIcon name="search-outline" width={16} height={16} /></span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search member…" className="w-full md:w-56 border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 rounded-xl pl-9 pr-3 py-2.5 text-sm focus:bg-white dark:focus:bg-[#0a1a12] outline-none dark:text-white" />
          </div>
          {canEdit && (
            <button onClick={openAdd} className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow">
              <EvaIcon name="person-add-outline" width={16} height={16} fill="currentColor" /> Add Member
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-[72px] rounded-2xl bg-paper dark:bg-[#0a1a12] border border-forest/10 dark:border-white/5 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-10 text-center text-slate-400 dark:text-slate-500">
          {members.length === 0 ? "No members yet. Click “Add Member” to add one." : `No members match “${search}”.`}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map((m) => (
            <div key={m.id} className="group flex items-center gap-3 bg-paper dark:bg-[#0a1a12] border border-forest/10 dark:border-white/5 rounded-2xl shadow-sm p-3 hover:shadow-md transition">
              <div className={`h-11 w-11 rounded-full ${colorFor(m.name || "")} text-white grid place-items-center font-bold text-sm shadow shrink-0`}>
                {initials(m.name || "—")}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-ink dark:text-paper truncate">{m.name || "Unnamed"}</div>
                <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                  <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${m.status === "Inactive" ? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400" : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300"}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${m.status === "Inactive" ? "bg-slate-400" : "bg-emerald-500"}`} /> {m.status || "Active"}
                  </span>
                  <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">{m.year}</span>
                </div>
              </div>
              {canEdit && (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                  <button onClick={() => openEdit(m)} title="Edit name" className="h-8 w-8 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 dark:text-white">
                    <EvaIcon name="edit-outline" width={14} height={14} />
                  </button>
                  <button onClick={() => remove(m)} title="Remove" className="h-8 w-8 grid place-items-center bg-white dark:bg-white/5 border border-red-200 dark:border-red-800 text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20">
                    <EvaIcon name="trash-2-outline" width={14} height={14} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && createPortal(
        <div className="fixed inset-0 w-screen h-screen bg-black/50 backdrop-blur-md grid place-items-center p-4 z-[100]" onClick={() => setModalOpen(false)}>
          <div onClick={e => e.stopPropagation()} className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/10 shadow-xl w-full max-w-md p-5">
            <h3 className="text-lg font-extrabold text-ink dark:text-paper">{editing ? "Edit Member" : "Add Member"}</h3>
            <label className="text-xs font-semibold text-ink/70 dark:text-paper/70 mt-4 block">Member name
              <input
                autoFocus
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && save()}
                placeholder="e.g., Hari Sarnam"
                className="mt-1 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3 py-2.5 outline-none focus:bg-white dark:focus:bg-[#0a1a12] dark:text-white"
              />
            </label>
            <label className="text-xs font-semibold text-ink/70 dark:text-paper/70 mt-4 block">Year
              <Dropdown value={yearInput} onChange={e => setYearInput(e.target.value)} size="compact" className="mt-1">
                <option>2024</option><option>2025</option><option>2026</option><option>2027</option><option>2028</option>
              </Dropdown>
            </label>
            <label className="text-xs font-semibold text-ink/70 dark:text-paper/70 mt-4 block">Status
              <Dropdown value={statusInput} onChange={e => setStatusInput(e.target.value as "Active" | "Inactive")} size="compact" className="mt-1">
                <option value="Active">Active — currently in roster</option>
                <option value="Inactive">Inactive — on leave / graduated</option>
              </Dropdown>
            </label>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModalOpen(false)} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 font-semibold dark:text-white">Cancel</button>
              <button onClick={save} disabled={saving} className="px-5 py-2.5 rounded-xl bg-emerald-600 dark:bg-emerald-600 dark:text-white text-white font-semibold flex items-center gap-2 disabled:opacity-60">
                {saving ? <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <EvaIcon name="checkmark-outline" width={16} height={16} />}
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
        , document.body)}
    </div>
  );
}
