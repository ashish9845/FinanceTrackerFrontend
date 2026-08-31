import { useEffect, useState } from "react";
import { api } from "../api/client";
import Dropdown from "../components/Dropdown";
import EvaIcon from "../components/EvaIcon";
import { Shimmer } from "../components/Shimmer";
import { useToastStore } from "../components/Toast";

const PAYMENT = ["Cash","Bank Transfer","eSewa","Khalti","Cheque","Other"];
const CUSTOM = "Custom (type your own)";

export default function AddTransaction(){
  const [cats,setCats]=useState<any[]>([]);
  const [loadingCats,setLoadingCats]=useState(true);
  const [type,setType]=useState<"income"|"expense">("income");
  const [categoryChoice,setCategoryChoice]=useState("");
  const [custom,setCustom]=useState("");
  const [date,setDate]=useState(new Date().toISOString().slice(0,10));
  const [amount,setAmount]=useState(100);
  const [desc,setDesc]=useState("");
  const [remarks,setRemarks]=useState("");
  const [payment,setPayment]=useState("Cash");
  const [voucher,setVoucher]=useState("");
  const [saving,setSaving]=useState(false);
  const [members,setMembers]=useState<any[]>([]);
  const [selectedMember,setSelectedMember]=useState("");
  const push = useToastStore(s=>s.push);

  const load=()=> {
    setLoadingCats(true);
    api.get("/categories").then(r=>setCats(r.data)).finally(()=> setLoadingCats(false));
  };
  useEffect(()=>{ load(); },[]);

  // Fix category selection: reset when type changes or cats load
  useEffect(()=>{
    const opts=cats.filter(c=>c.type===type).map(c=>c.name);
    if(opts.length===0){
      setCategoryChoice(CUSTOM);
    } else if(!opts.includes(categoryChoice) && categoryChoice!==CUSTOM){
      setCategoryChoice(opts[0]);
    }
  },[cats,type]);

  // Members picker: when Member Dues is selected, load that month's members (mirrors Members tab)
  useEffect(()=>{
    if(type==="income" && categoryChoice==="Member Dues"){
      const year = date.slice(0,4);
      api.get(`/member-dues?year=${year}`).then(r=>setMembers(r.data)).catch(()=>setMembers([]));
      setSelectedMember("");
    } else {
      setMembers([]);
      setSelectedMember("");
    }
  },[type, categoryChoice, date]);

  const monthMembers = members.filter(m => m.paymentDate?.slice(0,7) === date.slice(0,7));

  const options=[...cats.filter(c=>c.type===type).map(c=>c.name), CUSTOM];

  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();
    const category = categoryChoice===CUSTOM ? custom.trim() : categoryChoice;
    if(!category) return push("Please type your own category name","error");
    setSaving(true);
    try{
      await api.post("/transactions",{ txn_date: date, type, category, description: desc, amount: Number(amount), remarks, payment_method: payment, voucher_no: voucher });
      push(`Saved ${type}: Rs. ${amount} — ${category}`,"success");
      setDesc(""); setRemarks(""); setVoucher(""); setCustom("");
    }catch(err:any){ push(err.response?.data?.error||"Failed to save","error"); }
    finally{ setSaving(false); }
  };

  return (
    <div className="w-full">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-ink dark:text-paper">Add Transaction</h2>
        <p className="text-sm text-ink/60 dark:text-paper/60">Record income or expense — category can be custom and will be saved automatically.</p>
      </div>

      <div className="bg-paper dark:bg-[#0a1a12] rounded-[20px] border border-forest/10 dark:border-white/5 shadow-sm">
        <div className="h-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-t-[20px]" />
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Date <span className="text-xs font-normal text-slate-400 dark:text-slate-500">(MM/DD/YYYY)</span>
              <input type="date" value={date} onChange={e=>setDate(e.target.value)} className="mt-1.5 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-3 outline-none transition dark:text-white" />
            </label>
            <div className="text-sm font-medium text-slate-700 dark:text-slate-300">Type
              <div className="mt-1.5 grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-white/5 rounded-xl">
                <button type="button" onClick={()=>setType("income")} className={`py-2.5 rounded-lg font-semibold text-sm transition flex items-center justify-center gap-1.5 ${type==='income'?'bg-white dark:bg-white/10 shadow text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900':'text-ink/60 dark:text-paper/50'}`}><EvaIcon name="arrow-upward-outline" width={16} height={16} /> Income</button>
                <button type="button" onClick={()=>setType("expense")} className={`py-2.5 rounded-lg font-semibold text-sm transition flex items-center justify-center gap-1.5 ${type==='expense'?'bg-white dark:bg-white/10 shadow text-red-700 dark:text-red-300 border border-red-100 dark:border-red-900':'text-ink/60 dark:text-paper/50'}`}><EvaIcon name="arrow-downward-outline" width={16} height={16} /> Expense</button>
              </div>
            </div>
          </div>

          {loadingCats ? <Shimmer className="h-12 w-full" /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Category
              <Dropdown key={type} value={categoryChoice} onChange={e=>setCategoryChoice(e.target.value)} className="mt-1.5">
                {options.map(o=><option key={o} value={o}>{o}</option>)}
              </Dropdown>
            </label>
            {categoryChoice===CUSTOM ? (
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Your own category
                <input value={custom} onChange={e=>setCustom(e.target.value)} placeholder="e.g., Picnic Fund" className="mt-1.5 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
              </label>
            ) : <div className="flex items-end"><span className="text-xs bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-indigo-800 text-emerald-700 dark:text-indigo-300 px-3 py-2 rounded-full inline-flex items-center gap-1.5"><EvaIcon name="star-outline" width={14} height={14} /> Auto-saves if custom</span></div>}
          </div>
          )}

          {type==="income" && categoryChoice==="Member Dues" && (
            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl p-4 space-y-2">
              <label className="text-sm font-semibold text-amber-900 dark:text-amber-200 block"><span className="flex items-center gap-2"><EvaIcon name="people-outline" width={16} height={16} /> Member — from Members tab ({date.slice(0,7)})</span>
                <Dropdown value={selectedMember} onChange={e=>{
                  const v=e.target.value; setSelectedMember(v);
                  const m=members.find(x=>x.memberName===v);
                  if(m){
                    if(m.paymentDate) setDate(m.paymentDate);
                    setDesc(`${m.memberName} - Membership Fee`);
                    setAmount(m.outstandingBalance>0 ? m.outstandingBalance : m.totalDues);
                    setRemarks(`Dues ${(m.paymentDate || date).slice(0,7)} • ${m.paymentStatus} • Outstanding Rs.${m.outstandingBalance}`);
                    setPayment(m.paymentMethod || "Cash");
                    setVoucher(m.voucherNo || "");
                  }
                }} className="mt-1.5 border-amber-300 dark:border-amber-700 bg-white font-medium">
                  <option value="">— Select member for this month —</option>
                  {(monthMembers.length?monthMembers:members).map((m:any)=><option key={m.id} value={m.memberName}>{m.memberName} — {m.paymentStatus} (Outstanding Rs.{m.outstandingBalance} • {m.paymentDate?.slice(0,7) || m.paymentDate || "—"})</option>)}
                </Dropdown>
                <span className="text-xs font-normal text-amber-700/70 dark:text-amber-300/60">{monthMembers.length ? `${monthMembers.length} record(s) for ${date.slice(0,7)}` : members.length ? `No record for ${date.slice(0,7)} — showing all ${members.length}` : "No members for this year"}</span>
              </label>
            </div>
          )}

          <form onSubmit={submit} className="space-y-4 pt-2 border-t border-forest/10 dark:border-white/5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Amount (Rs.)
                <input type="number" step="0.01" value={amount} onChange={e=>setAmount(Number(e.target.value))} className="mt-1.5 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-3 outline-none font-semibold dark:text-white" />
              </label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Payment
                <Dropdown value={payment} onChange={e=>setPayment(e.target.value)} className="mt-1.5">{PAYMENT.map(p=><option key={p}>{p}</option>)}</Dropdown>
              </label>
            </div>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Description
              <input value={desc} onChange={e=>setDesc(e.target.value)} placeholder="e.g., Rotary Club support" className="mt-1.5 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Remarks <span className="font-normal text-slate-400">(for Excel)</span>
              <input value={remarks} onChange={e=>setRemarks(e.target.value)} placeholder="e.g., Amount provided by Rotary for plantation" className="mt-1.5 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Voucher No.
              <input value={voucher} onChange={e=>setVoucher(e.target.value)} placeholder="optional" className="mt-1.5 w-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-3 outline-none dark:text-white" />
            </label>
            <button disabled={saving} className="w-full bg-emerald-600 dark:bg-emerald-600 dark:text-white hover:bg-black dark:hover:bg-emerald-500 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 transition disabled:opacity-60">
              {saving ? <span className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <EvaIcon name="plus-circle-outline" width={18} height={18} fill="currentColor" />}
              {saving ? "Saving..." : "Save Transaction"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
