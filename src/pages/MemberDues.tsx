import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import EvaIcon from "../components/EvaIcon";
import Dropdown from "../components/Dropdown";
import { TableShimmer } from "../components/Shimmer";
import { useToastStore } from "../components/Toast";

type Due = {
  id: number;
  memberName: string;
  totalDues: number;
  amountPaid: number;
  outstandingBalance: number;
  paymentDate: string | null;
  paymentMethod: string;
  voucherNo: string;
  paymentStatus: string;
  remarks: string;
};

export default function MemberDues(){
  const { user } = useAuthStore();
  const canEdit = user?.role === "admin" || user?.role === "editor";
  const [rows,setRows]=useState<Due[]>([]);
  const [search,setSearch]=useState("");
  const [status,setStatus]=useState("All");
  const [year,setYear]=useState("2026");
  const [showForm,setShowForm]=useState(false);
  const [editId,setEditId]=useState<number|null>(null);
  const [form,setForm]=useState<any>({ memberName:"", totalDues:2000, amountPaid:0, paymentDate: new Date().toISOString().slice(0,10), paymentMethod:"Mobile Banking", voucherNo:"", remarks:"" });
  const [loading,setLoading]=useState(false);
  const [saving,setSaving]=useState(false);
  const [memberOptions,setMemberOptions]=useState<{id:number; name:string}[]>([]);
  const [showMemberPicker,setShowMemberPicker]=useState(false);
  const memberPickerRef=useRef<HTMLDivElement>(null);
  const push = useToastStore(s=>s.push);

  const load=()=>{
    setLoading(true);
    const q=new URLSearchParams({ search, status, year });
    api.get(`/member-dues?${q}`).then(r=>setRows(r.data)).catch(()=>push("Failed to load members","error")).finally(()=>setLoading(false));
  };
  useEffect(()=>{ load(); },[]);
  useEffect(()=>{ load(); },[status]);

  useEffect(()=>{
    const q = year === "All" ? "" : `?year=${year}`;
    api.get(`/members${q}`).then(r=>setMemberOptions(r.data)).catch(()=>{});
  },[year]);
  useEffect(()=>{
    if (showMemberPicker) {
      const h = (e: MouseEvent) => { if (memberPickerRef.current && !memberPickerRef.current.contains(e.target as Node)) setShowMemberPicker(false); };
      document.addEventListener("mousedown", h);
      return ()=> document.removeEventListener("mousedown", h);
    }
  },[showMemberPicker]);

  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();
    const payload={ ...form, totalDues: Number(form.totalDues), amountPaid: Number(form.amountPaid) };
    setSaving(true);
    try{
      if(editId) await api.put(`/member-dues/${editId}`, payload);
      else await api.post("/member-dues", payload);
      push(editId ? "Member updated" : "Member added","success");
      setShowForm(false); setEditId(null); setForm({ memberName:"", totalDues:2000, amountPaid:0, paymentDate: new Date().toISOString().slice(0,10), paymentMethod:"Mobile Banking", voucherNo:"", remarks:"" });
      load();
    } catch(err:any){ push(err.response?.data?.error||"Save failed","error"); }
    finally{ setSaving(false); }
  };
  const startEdit=(r:Due)=>{
    setEditId(r.id);
    setForm({ memberName:r.memberName, totalDues:r.totalDues, amountPaid:r.amountPaid, paymentDate: r.paymentDate||"", paymentMethod: r.paymentMethod, voucherNo: r.voucherNo, remarks: r.remarks });
    setShowForm(true);
  };
  const del=async(id:number)=>{ 
    if(!confirm("Delete this record?")) return;
    try{ await api.delete(`/member-dues/${id}`); push("Deleted","success"); load(); } catch{ push("Delete failed","error"); }
  };
  const exportExcel=async()=>{
    try{
      const res=await api.get(`/member-dues/export/excel?year=${year}`,{ responseType:"blob" });
      const url=URL.createObjectURL(res.data); const a=document.createElement("a"); a.href=url; a.download=`Members_Fee_${year}.xlsx`; a.click();
      push("Excel exported","success");
    } catch{ push("Export failed","error"); }
  };

  const totalDues = rows.reduce((s,r)=>s+r.totalDues,0);
  const totalPaid = rows.reduce((s,r)=>s+r.amountPaid,0);
  const totalOutstanding = rows.reduce((s,r)=>s+r.outstandingBalance,0);
  const paidFull = rows.filter(r=>r.paymentStatus==="Paid in Full").length;

  return (
    <div className="h-full flex flex-col gap-5 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-ink dark:text-paper flex items-center gap-2"><EvaIcon name="people-outline" width={22} height={22} /> Members Dues</h2>
          <p className="text-sm text-ink/60 dark:text-paper/60">Same columns as your Membership.xlsx — Members Fee sheet. Manage per-year dues.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportExcel} className="inline-flex items-center gap-2 bg-emerald-600 dark:bg-emerald-600 dark:text-white hover:bg-black dark:hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow"><EvaIcon name="download-outline" width={16} height={16} fill="currentColor" /> Export to Excel</button>
          {canEdit && <button onClick={()=>{ setEditId(null); setForm({ memberName:"", totalDues:2000, amountPaid:0, paymentDate: new Date().toISOString().slice(0,10), paymentMethod:"Mobile Banking", voucherNo:"", remarks:"" }); setShowForm(true); }} className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow"><EvaIcon name="person-add-outline" width={16} height={16} fill="white" /> Add Member</button>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 shrink-0">
        <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-4">
          <div className="text-xs font-semibold tracking-widest text-ink/60 dark:text-paper/60">Total Dues</div>
          <div className="mt-1 text-xl font-extrabold text-ink dark:text-paper">Rs. {totalDues.toLocaleString()}</div>
          <div className="text-xs text-ink/60 dark:text-paper/60">{rows.length} members</div>
        </div>
        <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-4">
          <div className="text-xs font-semibold tracking-widest text-emerald-600 dark:text-emerald-400">Amount Paid</div>
          <div className="mt-1 text-xl font-extrabold text-emerald-700 dark:text-emerald-300">Rs. {totalPaid.toLocaleString()}</div>
          <div className="text-xs text-ink/60 dark:text-paper/60">Paid in full: {paidFull}</div>
        </div>
        <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-4">
          <div className="text-xs font-semibold tracking-widest text-amber-600 dark:text-amber-400">Outstanding</div>
          <div className="mt-1 text-xl font-extrabold text-amber-700 dark:text-amber-300">Rs. {totalOutstanding.toLocaleString()}</div>
          <div className="text-xs text-ink/60 dark:text-paper/60">To collect</div>
        </div>
        <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-4 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink/60 dark:text-paper/60"><EvaIcon name="calendar-outline" width={14} height={14} /> Year</div>
          <Dropdown value={year} onChange={e=>setYear(e.target.value)} size="compact" className="mt-1 font-semibold">
            <option>2026</option><option>2025</option><option>2024</option><option>All</option>
          </Dropdown>
        </div>
      </div>

      <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-4 flex flex-wrap gap-3 shrink-0">
        <div className="relative flex-1 min-w-[220px]">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><EvaIcon name="search-outline" width={16} height={16} /></span>
          <input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load()} placeholder="Search member, voucher, method…" className="w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] rounded-xl pl-9 pr-3 py-2.5 outline-none text-sm dark:text-white" />
        </div>
        <Dropdown value={status} onChange={e=>setStatus(e.target.value)} size="compact" className="text-sm font-medium">
          <option>All</option><option>Paid in Full</option><option>Partial</option><option>Unpaid</option>
        </Dropdown>
        <button onClick={load} className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-1.5"><EvaIcon name="funnel-outline" width={16} height={16} fill="white" /> Filter</button>
      </div>

      {loading ? <TableShimmer rows={6} /> : (
      <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm overflow-hidden flex-1 min-h-0 flex flex-col">
        <div className="overflow-auto flex-1 min-h-0">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300"><tr>
              <th className="p-3 text-left font-semibold">S.No.</th>
              <th className="p-3 text-left font-semibold">Member Name</th>
              <th className="p-3 text-right font-semibold">Total Dues</th>
              <th className="p-3 text-right font-semibold">Amount Paid</th>
              <th className="p-3 text-right font-semibold">Outstanding</th>
              <th className="p-3 font-semibold">Payment Date</th>
              <th className="p-3 font-semibold">Method</th>
              <th className="p-3 font-semibold">Voucher</th>
              <th className="p-3 font-semibold">Status</th>
              <th className="p-3 font-semibold">Remarks</th>
              {canEdit && <th className="p-3">Actions</th>}
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.length===0 ? <tr><td colSpan={11} className="p-8 text-center text-slate-400 dark:text-slate-500">No records. Add members above.</td></tr> :
              rows.map((r,i)=>(
                <tr key={r.id} className="hover:bg-white/60 dark:hover:bg-slate-800/60">
                  <td className="p-3 text-center dark:text-slate-300">{i+1}</td>
                  <td className="p-3 font-semibold text-ink dark:text-paper">{r.memberName}</td>
                  <td className="p-3 text-right dark:text-slate-300">{r.totalDues.toLocaleString()}</td>
                  <td className="p-3 text-right font-semibold text-emerald-700 dark:text-emerald-300">{r.amountPaid.toLocaleString()}</td>
                  <td className="p-3 text-right font-semibold text-amber-700 dark:text-amber-300">{r.outstandingBalance.toLocaleString()}</td>
                  <td className="p-3 whitespace-nowrap dark:text-slate-300">{r.paymentDate || "-"}</td>
                  <td className="p-3 dark:text-slate-300">{r.paymentMethod || "-"}</td>
                  <td className="p-3 dark:text-slate-300">{r.voucherNo || "-"}</td>
                  <td className="p-3"><span className={`px-2.5 py-1 rounded-full text-xs font-bold border inline-flex items-center gap-1 ${r.paymentStatus==='Paid in Full'?'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800':r.paymentStatus==='Partial'?'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800':'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'}`}>{r.paymentStatus==='Paid in Full'?<EvaIcon name="checkmark-circle-2-outline" width={12} height={12} />:r.paymentStatus==='Partial'?<EvaIcon name="alert-circle-outline" width={12} height={12} />:null}{r.paymentStatus}</span></td>
                  <td className="p-3 max-w-[200px] truncate text-slate-600 dark:text-slate-400">{r.remarks}</td>
                  {canEdit && <td className="p-3 flex gap-1.5"><button onClick={()=>startEdit(r)} className="h-8 w-8 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg hover:bg-white dark:hover:bg-slate-700"><EvaIcon name="edit-outline" width={14} height={14} /></button><button onClick={()=>del(r.id)} className="h-8 w-8 grid place-items-center bg-white dark:bg-white/5 border border-red-200 dark:border-red-800 text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"><EvaIcon name="trash-2-outline" width={14} height={14} /></button></td>}
                </tr>
              ))}
            </tbody>
            {rows.length>0 && <tfoot className="bg-white dark:bg-white/5 font-bold"><tr><td className="p-3 text-center dark:text-white">Total</td><td></td><td className="p-3 text-right dark:text-white">{totalDues.toLocaleString()}</td><td className="p-3 text-right text-emerald-700 dark:text-emerald-300">{totalPaid.toLocaleString()}</td><td className="p-3 text-right text-amber-700 dark:text-amber-300">{totalOutstanding.toLocaleString()}</td><td colSpan={6}></td></tr></tfoot>}
          </table>
        </div>
      </div>
      )}

      {showForm && createPortal(
        <div className="fixed inset-0 w-screen h-screen bg-black/50 backdrop-blur-md grid place-items-center p-4 z-[100]" onClick={()=>setShowForm(false)}>
          <form onClick={e=>e.stopPropagation()} onSubmit={submit} className="bg-paper dark:bg-[#0a1a12] rounded-2xl shadow-xl max-w-2xl w-full p-6 space-y-3 border dark:border-slate-800">
            <h3 className="text-lg font-extrabold text-ink dark:text-paper">{editId ? `Edit #${editId}` : "Add Member Dues"}</h3>
            <p className="text-xs text-ink/60 dark:text-paper/60 -mt-2">Columns match your Membership.xlsx — Members Fee sheet. Outstanding auto-calculates.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="text-sm font-medium dark:text-slate-300">Member Name
                <div ref={memberPickerRef} className="relative mt-1">
                  <input value={form.memberName} onChange={e=>setForm({...form, memberName:e.target.value})} onFocus={()=>setShowMemberPicker(true)} placeholder="Type or choose from list" className="w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3 py-2.5 pr-9 outline-none focus:bg-white dark:focus:bg-[#0a1a12] dark:text-white" required/>
                  <button type="button" onClick={()=>setShowMemberPicker(o=>!o)} className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 grid place-items-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400">
                    <EvaIcon name={showMemberPicker ? "chevron-up-outline" : "chevron-down-outline"} width={16} height={16} />
                  </button>
                  {showMemberPicker && (
                    <div className="absolute left-0 right-0 z-10 mt-1 bg-white dark:bg-[#0a1a12] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl max-h-48 overflow-auto">
                      {(() => {
                        const filtered = memberOptions.filter(m => !form.memberName || m.name.toLowerCase().includes(form.memberName.toLowerCase()));
                        if (filtered.length === 0) return <div className="px-3 py-2.5 text-sm text-slate-400">No matches — keep typing to add custom name.</div>;
                        return filtered.map(m => (
                          <button key={m.id} type="button" onClick={()=>{ setForm({...form, memberName: m.name}); setShowMemberPicker(false); }} className="w-full text-left px-3 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-white/5 dark:text-white flex items-center justify-between">
                            <span>{m.name}</span>
                          </button>
                        ));
                      })()}
                    </div>
                  )}
                </div>
              </label>
              <label className="text-sm font-medium dark:text-slate-300">Total Dues (NRs.)<input type="number" value={form.totalDues} onChange={e=>setForm({...form, totalDues:e.target.value})} className="mt-1 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3 py-2.5 outline-none dark:text-white" /></label>
              <label className="text-sm font-medium dark:text-slate-300">Amount Paid (NRs.)<input type="number" value={form.amountPaid} onChange={e=>setForm({...form, amountPaid:e.target.value})} className="mt-1 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3 py-2.5 outline-none dark:text-white" /></label>
              <label className="text-sm font-medium dark:text-slate-300">Outstanding (auto)<input value={Math.max(0, Number(form.totalDues)-Number(form.amountPaid))} readOnly className="mt-1 w-full border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 rounded-xl px-3 py-2.5 text-amber-800 dark:text-amber-300 font-semibold" /></label>
              <label className="text-sm font-medium dark:text-slate-300">Payment Date<input type="date" value={form.paymentDate} onChange={e=>setForm({...form, paymentDate:e.target.value})} className="mt-1 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3 py-2.5 outline-none dark:text-white" /></label>
              <label className="text-sm font-medium dark:text-slate-300">Payment Method<Dropdown value={form.paymentMethod} onChange={e=>setForm({...form, paymentMethod:e.target.value})} size="compact" className="mt-1"><option>Mobile Banking</option><option>Cash</option><option>Bank Transfer</option><option>eSewa</option><option>Khalti</option><option>Cheque</option><option>Other</option></Dropdown></label>
              <label className="text-sm font-medium dark:text-slate-300">Voucher No.<input value={form.voucherNo} onChange={e=>setForm({...form, voucherNo:e.target.value})} className="mt-1 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3 py-2.5 outline-none dark:text-white" /></label>
              <label className="text-sm font-medium dark:text-slate-300">Remarks<input value={form.remarks} onChange={e=>setForm({...form, remarks:e.target.value})} placeholder="e.g., Cleared in full" className="mt-1 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 rounded-xl px-3 py-2.5 outline-none dark:text-white" /></label>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button type="button" onClick={()=>setShowForm(false)} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 font-semibold dark:text-white">Cancel</button>
              <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 dark:bg-emerald-600 dark:text-white hover:bg-black dark:hover:bg-emerald-500 text-white font-semibold flex items-center gap-2 disabled:opacity-60">
                {saving ? <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : null} {editId ? "Save changes" : "Add Member"}
              </button>
            </div>
          </form>
        </div>
        , document.body)}
    </div>
  );
}
