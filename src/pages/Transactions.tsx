import { useEffect, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { api } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import EvaIcon from "../components/EvaIcon";
import { Shimmer, TableShimmer } from "../components/Shimmer";
import { useToastStore } from "../components/Toast";
import Dropdown from "../components/Dropdown";

const CUSTOM = "Custom (type your own)";
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function Transactions(){
  const { user } = useAuthStore();
  const canEdit = user?.role === "admin" || user?.role === "editor";
  const [year,setYear]=useState("All");
  const [month,setMonth]=useState("All");
  const [type,setType]=useState("All");
  const [category,setCategory]=useState("All");
  const [search,setSearch]=useState("");
  const [rows,setRows]=useState<any[]>([]);
  const [cats,setCats]=useState<any[]>([]);
  const [loading,setLoading]=useState(false);
  const [page,setPage]=useState(1);
  const limit = 8;
  const [editId,setEditId]=useState<number|null>(null);
  const [editData,setEditData]=useState<any>({});
  const [customEdit,setCustomEdit]=useState("");
  const [saving,setSaving]=useState(false);
  const push = useToastStore(s=>s.push);

  const load=(ov:any={})=>{
    setLoading(true);
    const m = ov.month ?? month;
    const q=new URLSearchParams({ year: ov.year ?? year, month: m==="All"?"All":String(MONTHS.indexOf(m)+1), type: ov.type ?? type, category: ov.category ?? category, search: ov.search ?? search });
    api.get(`/transactions?${q}`).then(r=>setRows(r.data)).catch(()=>push("Failed to load records","error")).finally(()=>setLoading(false));
  };
  useEffect(()=>{ api.get("/categories").then(r=>setCats(r.data)); load(); },[]);

  // Real-time search with debounce (300ms) + throttle (500ms) — responsive but not spammy
  const lastSearchCall = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(()=>{
    if (search === "" && rows.length === 0) return;
    const now = Date.now();
    const throttleMs = 500;
    const debounceMs = 300;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const timeSinceLastCall = now - lastSearchCall.current;
    const delay = timeSinceLastCall >= throttleMs ? debounceMs : Math.max(debounceMs, throttleMs - timeSinceLastCall);
    debounceRef.current = setTimeout(()=>{
      lastSearchCall.current = Date.now();
      setPage(1);
      load();
    }, delay);
    return ()=>{ if (debounceRef.current) clearTimeout(debounceRef.current); };
  },[search]);

  const downloadFiltered=async()=>{
    try{
      const q=new URLSearchParams({ year, month: month==="All"?"All":String(MONTHS.indexOf(month)+1), type, category, search });
      const res=await api.get(`/reports/export/filtered?${q}`,{ responseType:"blob" });
      const url=URL.createObjectURL(res.data); const a=document.createElement("a"); a.href=url; a.download=`RAC_Filtered_${Date.now()}.xlsx`; a.click();
      push("Excel exported","success");
    } catch { push("Export failed","error"); }
  };

  const onCategoryChange=(value:string)=>{ setCategory(value); setPage(1); load({ category: value }); };

  const startEdit=(r:any)=>{
    setEditId(r.id);
    setEditData({ txn_date: r.txn_date, type: r.type, category: r.category, description: r.description, amount: r.amount, remarks: r.remarks, payment_method: r.payment_method, voucher_no: r.voucher_no });
    setCustomEdit("");
  };
  const saveEdit=async()=>{
    const cat = editData.category===CUSTOM ? customEdit.trim() : editData.category;
    if(!cat) return push("Type custom category","error");
    setSaving(true);
    try{
      await api.put(`/transactions/${editId}`,{ ...editData, category: cat, amount: Number(editData.amount) });
      push("Transaction updated","success");
      setEditId(null); load();
    } catch(e:any){ push(e.response?.data?.error||"Update failed","error"); }
    finally{ setSaving(false); }
  };
  const del=async(id:number)=>{ 
    if(!confirm("Delete this transaction?")) return;
    try{ await api.delete(`/transactions/${id}`); push("Deleted","success"); load(); } catch{ push("Delete failed","error"); }
  };

  const incomeCount = rows.filter(r=>r.type==="income").length;
  const expenseCount = rows.filter(r=>r.type==="expense").length;
  const totalPages = Math.max(1, Math.ceil(rows.length / limit));
  const paginatedRows = rows.slice((page-1)*limit, page*limit);
  useEffect(()=>{ if(page>totalPages) setPage(totalPages); },[totalPages]);

  const Tab = ({label, value, icon, count}:{label:string; value:string; icon:string; count?:number})=>(
    <button onClick={()=>{ if(type===value) return; setType(value); setCategory("All"); setPage(1); load({ type: value, category: "All" }); }} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition ${type===value ? "bg-emerald-600 text-white border-emerald-600 shadow-sm" : "bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}`}>
      <EvaIcon name={icon} width={16} height={16} /> {label} {count!==undefined && <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${type===value?'bg-white/20':'bg-slate-100 dark:bg-slate-700'}`}>{count}</span>}
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-ink dark:text-paper">View Records</h2>
          <p className="text-sm text-ink/60 dark:text-paper/60">Filter, search, edit, and export your ledger</p>
        </div>
        <button onClick={downloadFiltered} className="inline-flex items-center gap-2 bg-emerald-600 dark:bg-emerald-600 dark:text-white hover:bg-black dark:hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow">
          <EvaIcon name="download-outline" width={16} height={16} fill="currentColor" /> Export to Excel
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        <Tab label="All" value="All" icon="grid-outline" count={rows.length} />
        <Tab label="Income" value="income" icon="arrow-upward-outline" count={incomeCount} />
        <Tab label="Expenses" value="expense" icon="arrow-downward-outline" count={expenseCount} />
      </div>

      <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2"><EvaIcon name="options-2-outline" width={16} height={16} /> Filters</div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Year
            <Dropdown value={year} onChange={e=>setYear(e.target.value)} size="compact" className="mt-1">{["All","2024","2025","2026"].map(y=><option key={y}>{y}</option>)}</Dropdown>
          </label>
          <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Month
            <Dropdown value={month} onChange={e=>setMonth(e.target.value)} size="compact" className="mt-1">{["All", ...MONTHS].map(m=><option key={m}>{m}</option>)}</Dropdown>
          </label>
          <label className="text-xs font-semibold text-ink/70 dark:text-paper/70 col-span-2 md:col-span-1">Category
            <Dropdown value={category} onChange={e=>onCategoryChange(e.target.value)} size="compact" className="mt-1">{["All", ...cats.filter((c:any)=> type==="All" || c.type===type).map((c:any)=>c.name)].map(c=><option key={c}>{c}</option>)}</Dropdown>
          </label>
          <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Search
            <div className="relative mt-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><EvaIcon name="search-outline" width={16} height={16} /></span>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…" className="w-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 rounded-xl pl-9 pr-3 py-2.5 text-sm focus:bg-white dark:focus:bg-[#0a1a12] outline-none dark:text-white" />
            </div>
          </label>
          <label className="text-xs font-semibold text-transparent select-none">Apply
            <button onClick={()=>{ setPage(1); load(); }} className="mt-1 w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 px-4 py-2.5 h-[42px]"><EvaIcon name="funnel-outline" width={16} height={16} fill="white" /> Apply</button>
          </label>
        </div>
      </div>

      {loading ? <TableShimmer rows={6} /> : (
      <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm overflow-hidden">
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-300 sticky top-0 z-10"><tr><th className="text-left p-2.5 font-semibold">Date</th><th className="text-left p-2.5 font-semibold">Type</th><th className="text-left p-2.5 font-semibold">Category</th><th className="text-left p-2.5 font-semibold">Description</th><th className="text-right p-2.5 font-semibold">Amount</th><th className="text-left p-2.5 font-semibold">Remarks</th><th className="text-left p-2.5 font-semibold">By</th>{canEdit&&<th className="p-2.5">Actions</th>}</tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.length===0 ? <tr><td colSpan={8} className="p-6 text-center text-slate-400 dark:text-slate-500">No records match these filters.</td></tr> : (
                <>
                  {paginatedRows.map(r=>(
                <tr key={r.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/60">
                  <td className="p-2.5 whitespace-nowrap dark:text-slate-300">{r.txn_date}</td>
                  <td className="p-2.5"><span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${r.type==='income'?'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800':'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'}`}>{r.type}</span></td>
                  <td className="p-2.5 font-medium dark:text-white text-[13px]">{r.category}</td>
                  <td className="p-2.5 max-w-[200px] truncate dark:text-slate-300 text-[13px]">{r.description}</td>
                  <td className="p-2.5 text-right font-semibold dark:text-white text-[13px]">{r.amount.toLocaleString()}</td>
                  <td className="p-2.5 max-w-[200px] truncate text-slate-600 dark:text-slate-400 text-[13px]">{r.remarks}</td>
                  <td className="p-2.5 text-ink/60 dark:text-paper/60 text-[13px]">{r.recorded_by}</td>
                  {canEdit && <td className="p-2 flex gap-1"><button onClick={()=>startEdit(r)} className="h-7 w-7 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"><EvaIcon name="edit-outline" width={12} height={12} /></button><button onClick={()=>del(r.id)} className="h-7 w-7 grid place-items-center bg-white dark:bg-white/5 border border-red-200 dark:border-red-800 text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"><EvaIcon name="trash-2-outline" width={12} height={12} /></button></td>}
                </tr>
                  ))}
                  {Array.from({length: Math.max(0, limit - paginatedRows.length)}).map((_, i)=>(
                    <tr key={`blank-${i}`} className="h-[37px]" aria-hidden="true"><td colSpan={8}></td></tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
        <div className="shrink-0 px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap bg-paper dark:bg-[#0a1a12]">
          <span className="text-xs text-slate-500 dark:text-slate-400">Page {page} of {totalPages} • {rows.length} total • 8 per page</span>
          <div className="flex items-center gap-1.5">
            <button disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))} className="h-9 w-9 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg disabled:opacity-40 dark:text-white"><EvaIcon name="chevron-left-outline" width={16} height={16} /></button>
            {Array.from({length: totalPages},(_,i)=>i+1).filter(pn => pn===1 || pn===totalPages || Math.abs(pn-page)<=1).map((pn,i,arr)=>{
              const prev = arr[i-1];
              return (
                <span key={pn} className="flex items-center">
                  {prev && pn-prev>1 && <span className="px-1 text-slate-400">…</span>}
                  <button onClick={()=>setPage(pn)} className={`h-9 min-w-9 px-3 rounded-lg text-sm font-semibold border transition ${pn===page ? "bg-emerald-600 text-white border-emerald-600 shadow-sm" : "bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}`}>{pn}</button>
                </span>
              );
            })}
            <button disabled={page>=totalPages} onClick={()=>setPage(p=>Math.min(totalPages,p+1))} className="h-9 w-9 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg disabled:opacity-40 dark:text-white"><EvaIcon name="chevron-right-outline" width={16} height={16} /></button>
          </div>
        </div>
      </div>
      )}

      {editId && createPortal((
        <div className="fixed inset-0 w-screen h-screen bg-black/50 backdrop-blur-md grid place-items-center p-4 z-[100]" onClick={()=>setEditId(null)}>
          <div onClick={e=>e.stopPropagation()} className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-xl max-w-2xl w-full p-5 max-h-[90vh] overflow-auto">
            <h3 className="font-bold text-ink dark:text-paper mb-3">Edit #{editId}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Date
              <input type="date" value={editData.txn_date} onChange={e=>setEditData({...editData, txn_date:e.target.value})} className="mt-1 w-full border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 bg-white dark:bg-white/5 dark:text-white focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none" />
            </label>
            <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Type
              <Dropdown value={editData.type} onChange={e=>setEditData({...editData, type:e.target.value})} size="compact" className="mt-1"><option value="income">income</option><option value="expense">expense</option></Dropdown>
            </label>
          <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Category
            <Dropdown value={category} onChange={e=>setCategory(e.target.value)} size="compact" columns={2} className="mt-1">{["All", ...cats.map((c:any)=>c.name)].map(c=><option key={c}>{c}</option>)}</Dropdown>
          </label>
            {editData.category===CUSTOM && <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Custom category
              <input value={customEdit} onChange={e=>setCustomEdit(e.target.value)} placeholder="e.g., Picnic Fund" className="mt-1 w-full border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 bg-white dark:bg-white/5 dark:text-white focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none" />
            </label>}
            <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Description
              <input value={editData.description} onChange={e=>setEditData({...editData, description:e.target.value})} placeholder="e.g., Rotary support" className="mt-1 w-full border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 bg-white dark:bg-white/5 dark:text-white focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none" />
            </label>
            <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Amount (Rs.)
              <input type="number" value={editData.amount} onChange={e=>setEditData({...editData, amount:e.target.value})} className="mt-1 w-full border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 bg-white dark:bg-white/5 dark:text-white focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none font-semibold" />
            </label>
            <label className="text-xs font-semibold text-ink/70 dark:text-paper/70 md:col-span-2">Remarks <span className="font-normal text-ink/40">(for Excel)</span>
              <input value={editData.remarks} onChange={e=>setEditData({...editData, remarks:e.target.value})} placeholder="e.g., Social Media Winner" className="mt-1 w-full border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 bg-white dark:bg-white/5 dark:text-white focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none" />
            </label>
            <label className="text-xs font-semibold text-ink/70 dark:text-paper/70">Voucher No.
              <input value={editData.voucher_no} onChange={e=>setEditData({...editData, voucher_no:e.target.value})} placeholder="e.g., 005" className="mt-1 w-full border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 bg-white dark:bg-white/5 dark:text-white focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none" />
            </label>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={saveEdit} disabled={saving} className="bg-emerald-600 dark:bg-emerald-600 dark:text-white text-white px-5 py-2.5 rounded-xl font-semibold flex items-center gap-2 disabled:opacity-60">
              {saving ? <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <EvaIcon name="checkmark-outline" width={16} height={16} />} {saving?"Saving...":"Save changes"}
            </button>
            <button onClick={()=>setEditId(null)} className="bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 px-5 py-2.5 rounded-xl font-semibold dark:text-white">Cancel</button>
          </div>
          </div>
        </div>
      ), document.body)}
    </div>
  );
}
