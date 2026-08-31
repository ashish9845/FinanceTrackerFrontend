import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../api/client";
import EvaIcon from "../components/EvaIcon";
import { TableShimmer } from "../components/Shimmer";
import { useToastStore } from "../components/Toast";
import Dropdown from "../components/Dropdown";


const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];

export default function Reports(){
  const [fy,setFy]=useState(2026);
  const [monthly,setMonthly]=useState<any[]>([]);
  const [loading,setLoading]=useState(true);
  const [expMonth,setExpMonth]=useState(7);
  const [expYear,setExpYear]=useState(2026);
  const [exporting,setExporting]=useState(false);
  const [bd,setBd]=useState<{open:boolean; label:string; loading:boolean; income:any[]; expense:any[]}>({open:false,label:"",loading:false,income:[],expense:[]});
  const push = useToastStore(s=>s.push);

  const openBreakdown=(r:any)=>{
    setBd({open:true,label:r.month,loading:true,income:[],expense:[]});
    const pad=String(r.m).padStart(2,'0');
    const start=`${r.y}-${pad}-01`;
    const end=new Date(r.y, r.m, 0).toISOString().slice(0,10);
    api.get(`/reports/category-breakdown?start=${start}&end=${end}`).then(res=>{
      const rows:any[]=res.data||[];
      setBd(b=>({...b,loading:false,income:rows.filter(x=>x.type==='income'),expense:rows.filter(x=>x.type==='expense')}));
    }).catch(()=>{ push("Failed to load breakdown","error"); setBd(b=>({...b,loading:false})); });
  };
  const closeBreakdown=()=>setBd(b=>({...b,open:false}));

  const load=()=>{
    setLoading(true);
    api.get(`/reports/monthly-summary?fy=${fy}`).then(r=>setMonthly(r.data)).catch(()=>push("Failed to load report","error")).finally(()=>setLoading(false));
  };
  useEffect(()=>{ load(); },[fy]);

  const downloadLedger=async()=>{
    setExporting(true);
    try{
      const res=await api.get(`/reports/export/ledger?year=${expYear}&month=${expMonth}`,{ responseType:"blob" });
      const url=URL.createObjectURL(res.data); const a=document.createElement("a"); a.href=url; a.download=`RAC_Gokarneshwor_${MONTHS[expMonth-1]}_${expYear}.xlsx`; a.click();
      push("Excel exported","success");
    } catch{ push("Export failed","error"); }
    finally{ setExporting(false); }
  };

  const hasData = monthly.some(m=> m.income>0 || m.expense>0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-ink dark:text-paper">Monthly Report</h2>
          <p className="text-sm text-ink/60 dark:text-paper/60">FY Jul {fy} — Jun {fy+1} • Export matches your paper ledger</p>
        </div>
        <div className="flex items-center gap-2 bg-paper dark:bg-[#0a1a12] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 shadow-sm">
          <EvaIcon name="calendar-outline" width={16} height={16} />
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">FY</span>
          <Dropdown value={String(fy)} onChange={e=>setFy(Number(e.target.value))} size="compact" className="w-auto">
            <option value={2024}>2024</option><option value={2025}>2025</option><option value={2026}>2026</option>
          </Dropdown>
        </div>
      </div>

      {loading ? <TableShimmer rows={8} /> : (
        <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-bold text-ink dark:text-paper flex items-center gap-2"><EvaIcon name="trending-up-outline" width={18} height={18} /> Month by month</h3>
            <span className="text-xs bg-emerald-600 dark:bg-emerald-600 text-white dark:text-slate-900 px-2.5 py-1 rounded-full font-semibold">{monthly.length} months</span>
          </div>
          {!hasData && <div className="p-4 text-sm text-amber-700 bg-amber-50 dark:bg-amber-900/20 border-b dark:border-amber-800">No data for FY {fy}. Try FY 2025 (demo data is July 2025).</div>}
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300"><tr><th className="text-left p-3 font-semibold">Month</th><th className="text-right p-3 font-semibold">Income</th><th className="text-right p-3 font-semibold">Expense</th><th className="text-right p-3 font-semibold">Net</th><th className="text-right p-3 font-semibold">Cumulative</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">{monthly.map((r:any)=><tr key={r.month} onClick={()=>openBreakdown(r)} className="cursor-pointer hover:bg-slate-50/60 dark:hover:bg-slate-800/60"><td className="p-3 font-medium dark:text-white flex items-center gap-1.5">{r.month}<EvaIcon name="arrow-forward-outline" width={14} height={14} className="text-slate-400" /></td><td className="p-3 text-right text-emerald-700 dark:text-emerald-400 font-semibold">{r.income.toLocaleString()}</td><td className="p-3 text-right text-red-600 dark:text-red-400 font-semibold">{r.expense.toLocaleString()}</td><td className={`p-3 text-right font-bold ${r.net>=0?'text-ink dark:text-paper':'text-red-600'}`}>{r.net.toLocaleString()}</td><td className="p-3 text-right font-semibold dark:text-white">{r.cumulative.toLocaleString()}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-gradient-to-br from-slate-900 to-indigo-900 dark:from-slate-800 dark:to-indigo-900 rounded-2xl p-6 text-white shadow-sm">
        <h3 className="font-bold flex items-center gap-2"><EvaIcon name="download-outline" width={18} height={18} fill="white" /> Export to Excel</h3>
        <p className="text-sm text-white/70 mt-1">Club header + INCOME/EXPENSES side-by-side with S.No., Description, Amount, Remarks + Totals + signatures.</p>
        <div className="mt-4 flex flex-wrap gap-3 items-end bg-white/10 p-4 rounded-2xl border border-white/10">
          <label className="text-sm inline-flex items-center gap-2">Month<Dropdown value={String(expMonth)} onChange={e=>setExpMonth(Number(e.target.value))} className="bg-white text-slate-900 border-white">{MONTHS.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</Dropdown></label>
          <label className="text-sm inline-flex items-center gap-2">Year<Dropdown value={String(expYear)} onChange={e=>setExpYear(Number(e.target.value))} className="bg-white text-slate-900 border-white"><option>2024</option><option>2025</option><option>2026</option></Dropdown></label>
          <button onClick={downloadLedger} disabled={exporting} className="ml-auto inline-flex items-center gap-2 bg-white text-slate-900 px-5 py-2.5 rounded-xl font-bold hover:bg-slate-100 transition disabled:opacity-60">
            {exporting ? <span className="h-4 w-4 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin" /> : <EvaIcon name="download-outline" width={16} height={16} />} {exporting?"Exporting...":"Export to Excel"}
          </button>
        </div>
      </div>

      {bd.open && createPortal(
        <div className="fixed inset-0 w-screen h-screen bg-black/50 backdrop-blur-md grid place-items-center p-4 z-[100]" onClick={closeBreakdown}>
          <div onClick={e=>e.stopPropagation()} className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-xl max-w-3xl w-full p-5 max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="font-bold text-lg text-ink dark:text-paper flex items-center gap-2"><EvaIcon name="pie-chart-outline" width={20} height={20} /> {bd.label} breakdown</h3>
              <button onClick={closeBreakdown} className="h-8 w-8 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"><EvaIcon name="close-outline" width={16} height={16} /></button>
            </div>
            {bd.loading ? <div className="p-10 text-center text-slate-400"><span className="inline-block h-6 w-6 border-2 border-slate-300 border-t-emerald-600 rounded-full animate-spin" /></div> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-900/10 p-4">
                <div className="flex items-center justify-between mb-3"><span className="font-bold text-emerald-700 dark:text-emerald-300">Income</span><span className="font-extrabold text-emerald-700 dark:text-emerald-300">{bd.income.reduce((s:number,x:any)=>s+x.total,0).toLocaleString()}</span></div>
                {bd.income.length===0 ? <p className="text-sm text-slate-500 dark:text-slate-400">No income records.</p> : (
                  <ul className="space-y-2">
                    {bd.income.map((x:any,i)=>(
                      <li key={i} className="flex items-center justify-between text-sm"><span className="dark:text-slate-200">{x.category}</span><span className="font-semibold dark:text-white">{Number(x.total).toLocaleString()}</span></li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-2xl border border-red-200 dark:border-red-800 bg-red-50/40 dark:bg-red-900/10 p-4">
                <div className="flex items-center justify-between mb-3"><span className="font-bold text-red-700 dark:text-red-300">Expense</span><span className="font-extrabold text-red-700 dark:text-red-300">{bd.expense.reduce((s:number,x:any)=>s+x.total,0).toLocaleString()}</span></div>
                {bd.expense.length===0 ? <p className="text-sm text-slate-500 dark:text-slate-400">No expense records.</p> : (
                  <ul className="space-y-2">
                    {bd.expense.map((x:any,i)=>(
                      <li key={i} className="flex items-center justify-between text-sm"><span className="dark:text-slate-200">{x.category}</span><span className="font-semibold dark:text-white">{Number(x.total).toLocaleString()}</span></li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            )}
          </div>
        </div>
        , document.body)}
    </div>
  );
}
