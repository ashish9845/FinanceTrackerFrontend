import { useEffect, useState } from "react";
import { api } from "../api/client";
import EvaIcon from "../components/EvaIcon";
import { CardShimmer } from "../components/Shimmer";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from "recharts";
import Dropdown from "../components/Dropdown";

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading,setLoading]=useState(true);
  const [fy, setFy] = useState<number>(2026);
  const [activeBar, setActiveBar] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [isDark, setIsDark] = useState(false);
  useEffect(()=>{
    const check = ()=> setIsDark(document.documentElement.classList.contains("dark"));
    check();
    const obs = new MutationObserver(check);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return ()=> obs.disconnect();
  },[]);
  useEffect(()=>{
    setLoading(true);
    setSelectedMonth(null);
    api.get(`/reports/dashboard?fy=${fy}`).then(r=>setData(r.data)).catch(()=>{}).finally(()=>setLoading(false));
  },[fy]);
  if(loading || !data) return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CardShimmer /><CardShimmer /><CardShimmer />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_0.9fr] gap-4">
        <div className="bg-paper dark:bg-[#0a1a12] rounded-[20px] border border-forest/10 p-5 h-[360px] animate-pulse" />
        <div className="bg-paper dark:bg-[#0a1a12] rounded-[20px] border border-forest/10 p-5 h-[360px] animate-pulse" />
      </div>
    </div>
  );
  const fmt = (n:number)=> `Rs. ${n.toLocaleString()}`;
  const net = data.totals.income - data.totals.expense;
  const allTimeNet = data.allTime.income - data.allTime.expense;
  const MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const chartData = (data.monthly as any[]).map(m=> ({ name: MONTHS_SHORT[Number(m.ym.slice(5))-1] || m.ym.slice(5), income: m.income, expense: m.expense }));
  const incomeFill = isDark ? "#059669" : "#0E3B2E";
  const expenseFill = isDark ? "#dc2626" : "#8C2F1B";
  const axisColor = isDark ? "#6ee7b7" : "#7A9A7E";
  const gridColor = isDark ? "rgba(16,185,129,0.12)" : "rgba(14,59,46,0.08)";
  const isMonthSelected = selectedMonth !== null && chartData[selectedMonth] != null;
  const sel = isMonthSelected ? chartData[selectedMonth!] : null;
  const displayNet = sel ? (sel.income - sel.expense) : net;
  const displayIncome = sel ? sel.income : data.totals.income;
  const displayExpense = sel ? sel.expense : data.totals.expense;
  const displayPeriod = sel ? `${sel.name.toUpperCase()} ${fy}` : `JUL ${fy} — JUN ${fy+1}`;

  return (
    <div className="space-y-4 h-full flex flex-col overflow-hidden">
      {/* Eyebrow + FY */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] tracking-[0.16em] font-bold text-moss">TREASURER’S LEDGER • FY {fy}–{String(fy+1).slice(-2)}</p>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-ink dark:text-paper leading-none mt-1">Every rupee, accounted for.</h2>
        </div>
        <div className="flex items-center gap-2 bg-paper dark:bg-[#0a1a12] border border-forest/10 rounded-xl pl-3 pr-8 py-2 shadow-sm">
          <EvaIcon name="calendar-outline" width={16} height={16} />
          <span className="text-xs font-semibold text-ink/60 dark:text-paper/60">FY</span>
          <Dropdown value={String(fy)} onChange={e=>setFy(Number(e.target.value))} size="compact" className="w-auto">
            <option value={2024}>2024</option><option value={2025}>2025</option><option value={2026}>2026</option>
          </Dropdown>
        </div>
      </div>

      {/* Hero thesis: the sheet */}
      <div className="relative bg-paper dark:bg-[#0a1a12] rounded-[24px] border border-forest/10 dark:border-white/5 shadow-sm overflow-hidden">
        <div className="absolute inset-0 lokta opacity-60 pointer-events-none" />
        <div className="h-1 bg-gradient-to-r from-forest via-gold to-brick" />
        <div className="relative p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-[11px] tracking-[0.14em] font-bold text-moss">NET BALANCE • {displayPeriod}</p>
              <div className="font-display text-5xl md:text-6xl font-bold text-ink dark:text-paper leading-none mt-1 tracking-tight">
                <span className="font-mono text-2xl align-super text-moss">Rs.</span> {displayNet.toLocaleString()}
              </div>
              <p className="mono text-xs text-ink/50 dark:text-paper/50 mt-1">District 3292 • Club ID 8827606 • Chartered 3 Sept 2025 {isMonthSelected && <button onClick={()=>setSelectedMonth(null)} className="ml-2 underline decoration-dotted text-ink/60 hover:text-ink">× clear</button>}</p>
              <div className="mt-4 flex flex-wrap gap-2 font-mono text-xs">
                <span className="px-2.5 py-1 rounded-full bg-forest text-paper border border-forest">Income {fmt(displayIncome)}</span>
                <span className="px-2.5 py-1 rounded-full bg-brick text-white">Expense {fmt(displayExpense)}</span>
                <button onClick={()=> isMonthSelected && setSelectedMonth(null)} className={`px-2.5 py-1 rounded-full border text-xs ${isMonthSelected ? "bg-gold/15 border-gold/30 text-forest dark:bg-gold/25 dark:border-gold/50 dark:text-gold font-bold" : "bg-paper dark:bg-white/5 border-forest/15 dark:border-white/10 text-ink dark:text-paper"}`}>{isMonthSelected ? `${sel!.name} net ${fmt(displayNet)} • click to reset` : `All-time ${fmt(allTimeNet)}`}</button>
              </div>
            </div>
            <div className="hidden md:block text-right">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gold/15 border border-gold/30 text-forest dark:text-gold text-xs font-bold">
                <span className="h-2 w-2 rounded-full bg-gold animate-pulse" /> 9 paid in full
              </div>
              <div className="mt-3 inline-block rotate-[-2deg] border-[2.5px] border-brick text-brick font-display font-bold tracking-[0.12em] px-4 py-1.5 rounded-lg bg-white/80 dark:bg-paper/90">
                {net>=0 ? "RECONCILED" : "REVIEW"}
              </div>
              <p className="mt-1 text-[10px] tracking-widest text-ink/40 dark:text-paper/40">STAMPED • {new Date().toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_0.9fr] gap-4 flex-1 min-h-0">
        <div className="bg-paper dark:bg-[#0a1a12] rounded-[20px] border border-forest/10 dark:border-white/5 shadow-sm p-4 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between shrink-0">
            <h3 className="font-display font-bold text-ink dark:text-paper flex items-center gap-2"><EvaIcon name="bar-chart-outline" width={18} height={18} /> Kosh — month by month</h3>
            <span className="mono text-[11px] px-2 py-1 rounded-full bg-forest text-paper">FY {fy}</span>
          </div>
          <div className="h-[200px] mt-3 outline-none focus:outline-none [&_*:focus]:outline-none shrink-0" tabIndex={-1} style={{outline: 'none'}} onClick={(e: any)=>{ if (!(e.target as Element).closest?.('.recharts-bar-rectangle, .recharts-rectangle')) setSelectedMonth(null); }}>
            <ResponsiveContainer width="100%" height="100%" style={{outline: 'none'}}>
              <BarChart data={chartData} barCategoryGap="28%" onMouseLeave={()=>{ setActiveBar(null); setActiveIndex(null); }}>
                <CartesianGrid strokeDasharray="2 6" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" tick={{fontSize:11, fontFamily:"Poppins"}} stroke={axisColor} axisLine={false} tickLine={false} />
                <YAxis tick={{fontSize:11, fontFamily:"Poppins"}} stroke={axisColor} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{fill: 'transparent'}}
                  isAnimationActive={false}
                  animationDuration={0}
                  wrapperStyle={{ outline: 'none' }}
                  content={({active, payload, label}: any) => {
                    if (!active || !payload?.length || activeBar === null) return null;
                    return (
                      <div className="bg-white border border-forest/10 rounded-xl shadow-xl px-3.5 py-3 min-w-[160px]">
                        <p className="text-xs font-extrabold tracking-wide text-ink mb-1.5">{label}</p>
                        <div className="space-y-1">
                          {payload.map((p:any)=> {
                            const dimmed = activeBar !== null && activeBar !== p.dataKey;
                            return (
                              <p key={p.dataKey} className="text-xs font-semibold flex justify-between gap-4" style={{opacity: dimmed ? 0.45 : 1, color: p.dataKey==='income' ? '#0E3B2E' : '#8C2F1B', transition: 'opacity 150ms'}}>
                                <span className="capitalize">{p.dataKey}</span><span>Rs. {Number(p.value).toLocaleString()}</span>
                              </p>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="income" fill={incomeFill} radius={[6,6,0,0]} cursor="pointer" onClick={(_, idx: number)=> setSelectedMonth(prev => prev===idx ? null : idx)} onMouseEnter={(_, idx: number)=>{ setActiveBar('income'); setActiveIndex(idx); }} onMouseLeave={()=>{ setActiveBar(null); setActiveIndex(null); }} style={{transition: 'opacity 150ms'}}>
                  {chartData.map((_:any, idx: number) => {
                    const isDimmed = activeBar==='expense' && activeIndex===idx;
                    const isUnselected = selectedMonth !== null && selectedMonth !== idx;
                    return <Cell key={`inc-${idx}`} fill={incomeFill} fillOpacity={isDimmed ? 0.35 : isUnselected ? 0.45 : 1} style={{transition: 'opacity 150ms'}} />;
                  })}
                </Bar>
                <Bar dataKey="expense" fill={expenseFill} radius={[6,6,0,0]} cursor="pointer" onClick={(_, idx: number)=> setSelectedMonth(prev => prev===idx ? null : idx)} onMouseEnter={(_, idx: number)=>{ setActiveBar('expense'); setActiveIndex(idx); }} onMouseLeave={()=>{ setActiveBar(null); setActiveIndex(null); }} style={{transition: 'opacity 150ms'}}>
                  {chartData.map((_:any, idx: number) => {
                    const isDimmed = activeBar==='income' && activeIndex===idx;
                    const isUnselected = selectedMonth !== null && selectedMonth !== idx;
                    return <Cell key={`exp-${idx}`} fill={expenseFill} fillOpacity={isDimmed ? 0.35 : isUnselected ? 0.45 : 1} style={{transition: 'opacity 150ms'}} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-paper dark:bg-[#0a1a12] rounded-[20px] border border-forest/10 dark:border-white/5 shadow-sm p-4 flex flex-col">
          <h3 className="font-display font-bold text-ink dark:text-paper">Recent entries</h3>
          <p className="mono text-xs text-moss mb-3">Latest 5 • ink on paper</p>
          <ul className="divide-y divide-forest/5 dark:divide-white/5">
            {data.recent.slice(0,5).map((r:any)=> (
              <li key={r.id} className="flex items-center justify-between py-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink dark:text-paper truncate">{r.category} <span className="font-normal text-ink/60 dark:text-paper/60">— {r.description.slice(0,28)}</span></div>
                  <div className="mono text-xs text-moss">{r.txn_date} • {r.payment_method} • <span className="text-ink/40">{r.voucher_no || "—"}</span></div>
                </div>
                <span className={`shrink-0 ml-3 mono px-2.5 py-1 rounded-full text-xs font-bold border ${r.type==='income'?'bg-forest text-paper border-forest':'bg-brick text-white border-brick'}`}>{r.type==='income'?'+':'-'}{fmt(r.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
