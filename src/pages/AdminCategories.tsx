import { useEffect, useState } from "react";
import { api } from "../api/client";
import EvaIcon from "../components/EvaIcon";
import { useToastStore } from "../components/Toast";
import Dropdown from "../components/Dropdown";

type Tab = "All" | "income" | "expense";

export default function AdminCategories(){
  const [cats,setCats]=useState<any[]>([]);
  const [name,setName]=useState("");
  const [type,setType]=useState<"income"|"expense">("income");
  const [activeTab,setActiveTab]=useState<Tab>("All");
  const [loading,setLoading]=useState(false);
  const [saving,setSaving]=useState(false);
  const push = useToastStore(s=>s.push);

  const load=()=> {
    setLoading(true);
    api.get("/categories").then(r=>setCats(r.data)).catch(()=>push("Failed to load categories","error")).finally(()=>setLoading(false));
  };
  useEffect(()=>{ load(); },[]);

  // keep type in sync with active tab when tab is income/expense
  useEffect(()=>{
    if(activeTab==="income" || activeTab==="expense") setType(activeTab);
  },[activeTab]);

  const add=async(e:React.FormEvent)=>{
    e.preventDefault();
    const trimmed = name.trim();
    if(!trimmed) return push("Please enter a category name","error");
    setSaving(true);
    try{
      await api.post("/categories",{name: trimmed, type});
      push(`Category "${trimmed}" added as ${type}`,"success");
      setName("");
      load();
    }
    catch(err:any){
      const msg = err.response?.data?.error || "Add failed";
      push(msg==="Category already exists" ? `"${trimmed}" already exists` : msg,"error");
    }
    finally{ setSaving(false); }
  };

  const del=async(id:number, catName:string)=>{
    if(!confirm(`Delete category "${catName}"? Existing transactions will keep their category text.`)) return;
    try{ await api.delete(`/categories/${id}`); push("Deleted","success"); load(); } catch{ push("Delete failed","error"); }
  };

  const filtered = activeTab==="All" ? cats : cats.filter(c=>c.type===activeTab);
  const incomeCount = cats.filter(c=>c.type==="income").length;
  const expenseCount = cats.filter(c=>c.type==="expense").length;

  const TabBtn = ({label, value, icon, count}:{label:string; value:Tab; icon:string; count:number})=>(
    <button onClick={()=>setActiveTab(value)} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition ${activeTab===value ? "bg-emerald-600 text-white border-emerald-600 shadow-sm" : "bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700"}`}>
      <EvaIcon name={icon} width={16} height={16} /> {label} <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${activeTab===value?'bg-white/20':'bg-slate-100 dark:bg-slate-700'}`}>{count}</span>
    </button>
  );

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-ink dark:text-paper">Manage Categories</h2>
        <p className="text-sm text-ink/60 dark:text-paper/60">Add or remove income & expense categories — custom ones from transactions appear here automatically.</p>
      </div>

      <form onSubmit={add} className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-5">
        <div className="flex items-center gap-2 font-bold text-ink dark:text-paper mb-3"><EvaIcon name="pricetags-outline" width={18} height={18} /> Add category</div>
        <div className="flex flex-col md:flex-row gap-3">
          <input
            value={name}
            onChange={e=>setName(e.target.value)}
            placeholder="e.g., Picnic Fund"
            className="flex-1 border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] rounded-xl px-3.5 py-3 outline-none dark:text-white"
            required
          />
          <Dropdown value={type} onChange={e=>setType(e.target.value as any)} className="md:w-40">
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </Dropdown>
          <button disabled={saving} className="bg-emerald-600 dark:bg-emerald-600 dark:text-white hover:bg-black dark:hover:bg-emerald-500 text-white px-6 rounded-xl font-semibold flex items-center justify-center gap-1.5 disabled:opacity-60 shrink-0">
            {saving ? <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <EvaIcon name="plus-outline" width={16} height={16} fill="currentColor" />} Add
          </button>
        </div>
        {activeTab!=="All" && <p className="text-xs text-ink/60 dark:text-paper/60 mt-2">Adding to <span className="font-semibold capitalize">{activeTab}</span> tab</p>}
      </form>

      <div className="flex gap-2 flex-wrap">
        <TabBtn label="All" value="All" icon="grid-outline" count={cats.length} />
        <TabBtn label="Income" value="income" icon="arrow-upward-outline" count={incomeCount} />
        <TabBtn label="Expenses" value="expense" icon="arrow-downward-outline" count={expenseCount} />
      </div>

      {loading ? <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{[1,2,3,4].map(i=><div key={i} className="h-20 bg-slate-100 dark:bg-white/5 rounded-2xl animate-pulse" />)}</div> : (
        filtered.length===0 ? (
          <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-dashed border-slate-300 dark:border-white/10 p-8 text-center">
            <EvaIcon name="inbox-outline" width={32} height={32} />
            <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">No {activeTab==="All" ? "" : activeTab} categories</p>
            <p className="text-xs text-ink/60 dark:text-paper/60">Add one above or create via “Custom (type your own)” in Add Transaction</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map((c:any)=>(
              <div key={c.id} className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm p-4 flex items-center justify-between group hover:shadow-md transition">
                <div>
                  <div className="font-semibold text-ink dark:text-paper group-hover:scale-[1.01] transition-transform">{c.name}</div>
                  <span className={`mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${c.type==='income'?'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800':'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'}`}>
                    <EvaIcon name={c.type==='income'?'arrow-upward-outline':'arrow-downward-outline'} width={12} height={12} /> {c.type}
                  </span>
                </div>
                <button onClick={()=>del(c.id, c.name)} className="h-9 px-3 bg-white dark:bg-white/5 border border-red-200 dark:border-red-800 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-1.5 group-hover:scale-105 transition-transform">
                  <EvaIcon name="trash-2-outline" width={16} height={16} /> Delete
                </button>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
