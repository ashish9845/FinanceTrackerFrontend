import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../api/client";
import EvaIcon from "../components/EvaIcon";
import { TableShimmer } from "../components/Shimmer";
import { useToastStore } from "../components/Toast";

type HistoryEntry = {
  id: number;
  entityType: "transaction" | "member_due" | "member";
  entityId: number;
  transactionId: number | null;
  memberDuesId: number | null;
  action: "added" | "edited" | "deleted";
  oldData: any;
  newData: any;
  changedBy: string;
  changedAt: string;
};

type HistoryResponse = {
  history: HistoryEntry[];
  total: number;
  page: number;
  totalPages: number;
  limit: number;
};

const fmtAmt = (n: any) => `Rs. ${Number(n ?? 0).toLocaleString()}`;

function summary(e: HistoryEntry): string {
  const d = e.action === "deleted" ? e.oldData : e.newData;
  if (!d) return `${e.entityType === "member_due" ? "Member Due" : e.entityType === "member" ? "Member" : "Transaction"} #${e.entityId}`;
  if (e.entityType === "member_due") {
    const name = d.memberName || d.member_name || "—";
    const status = d.paymentStatus || d.payment_status || "";
    return `${name} — ${status || "(no status)"}`;
  }
  if (e.entityType === "member") {
    const name = d.name || "—";
    const year = d.year || "";
    const status = d.status || "";
    return `${name} — ${year} (${status || "—"})`;
  }
  return `${d.category || "—"} — ${d.description || "(no description)"}`;
}

function entryType(e: HistoryEntry): string {
  if (e.entityType === "member_due") {
    const d = e.action === "deleted" ? e.oldData : e.newData;
    return d?.paymentStatus || d?.payment_status || "—";
  }
  if (e.entityType === "member") {
    const d = e.action === "deleted" ? e.oldData : e.newData;
    return d?.status || "—";
  }
  const d = e.action === "deleted" ? e.oldData : e.newData;
  return d?.type || "—";
}

function typeBadgeClass(e: HistoryEntry): string {
  const t = entryType(e);
  if (e.entityType === "member_due") {
    if (t === "Paid in Full") return "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
    if (t === "Partial") return "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800";
    if (t === "Unpaid") return "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800";
    return "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  }
  if (e.entityType === "member") {
    if (t === "Active") return "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800";
    if (t === "Inactive") return "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700";
    return "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  }
  return t === "income" ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800" : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800";
}

function getField(obj: any, ...keys: string[]): any {
  for (const k of keys) if (obj && obj[k] !== undefined) return obj[k];
  return undefined;
}

function diffList(e: HistoryEntry) {
  if (e.action !== "edited" || !e.oldData || !e.newData) return [];
  const isDue = e.entityType === "member_due";
  const isMember = e.entityType === "member";
  const fields: [string, string[], (v: any) => string][] = isMember ? [
    ["Name", ["name"], (v) => String(v ?? "")],
    ["Year", ["year"], (v) => String(v ?? "")],
    ["Status", ["status"], (v) => String(v ?? "")],
  ] : isDue ? [
    ["Member", ["memberName", "member_name"], (v) => String(v ?? "")],
    ["Total Dues", ["totalDues", "total_dues"], (v) => fmtAmt(v)],
    ["Amount Paid", ["amountPaid", "amount_paid"], (v) => fmtAmt(v)],
    ["Outstanding", ["outstandingBalance", "outstanding_balance"], (v) => fmtAmt(v)],
    ["Payment Date", ["paymentDate", "payment_date"], (v) => String(v ?? "")],
    ["Payment Method", ["paymentMethod", "payment_method"], (v) => String(v ?? "")],
    ["Voucher", ["voucherNo", "voucher_no"], (v) => String(v ?? "")],
    ["Status", ["paymentStatus", "payment_status"], (v) => String(v ?? "")],
    ["Remarks", ["remarks"], (v) => String(v ?? "")],
  ] : [
    ["Date", ["txnDate", "txn_date"], (v) => String(v ?? "")],
    ["Type", ["type"], (v) => String(v ?? "")],
    ["Category", ["category"], (v) => String(v ?? "")],
    ["Description", ["description"], (v) => String(v ?? "")],
    ["Amount", ["amount"], (v) => fmtAmt(v)],
    ["Remarks", ["remarks"], (v) => String(v ?? "")],
    ["Payment", ["paymentMethod", "payment_method"], (v) => String(v ?? "")],
    ["Voucher", ["voucherNo", "voucher_no"], (v) => String(v ?? "")],
  ];
  const out: { field: string; from: string; to: string }[] = [];
  for (const [label, keys, fmt] of fields) {
    const from = fmt(getField(e.oldData, ...keys));
    const to = fmt(getField(e.newData, ...keys));
    if (from !== to) out.push({ field: label, from, to });
  }
  return out;
}

const actionBadge = (action: HistoryEntry["action"]) =>
  action === "added"
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : action === "edited"
    ? "bg-amber-50 text-amber-700 border-amber-200"
    : "bg-red-50 text-red-700 border-red-200";

export default function History(){
  const push = useToastStore(s=>s.push);
  const [data,setData] = useState<HistoryResponse|null>(null);
  const [page,setPage] = useState(1);
  const [loading,setLoading] = useState(true);
  const [expanded,setExpanded] = useState<number|null>(null);
  const [detail,setDetail] = useState<HistoryEntry|null>(null);

  const load=()=>{
    setLoading(true);
    api.get(`/history?page=${page}&limit=8`).then(r=>setData(r.data)).catch(()=>push("Failed to load history","error")).finally(()=>setLoading(false));
  };
  useEffect(()=>{ load(); },[page]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-ink dark:text-paper flex items-center gap-2"><EvaIcon name="clock-outline" width={22} height={22} /> History</h2>
          <p className="text-sm text-ink/60 dark:text-paper/60">Every add, edit, and delete on transactions, member dues & members — {data?.total ?? 0} entries, 8 per page</p>
        </div>
        <button onClick={load} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow flex items-center gap-1.5"><EvaIcon name="refresh-outline" width={16} height={16} fill="white" /> Refresh</button>
      </div>

      {loading ? <TableShimmer rows={8} /> : (
      <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/5 shadow-sm overflow-hidden flex flex-col h-[500px]">
        <div className="overflow-hidden flex-1">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-300"><tr>
              <th className="text-left p-3 font-semibold">When</th>
              <th className="text-left p-3 font-semibold">Action</th>
              <th className="text-left p-3 font-semibold">Record</th>
              <th className="text-left p-3 font-semibold">Type</th>
              <th className="text-left p-3 font-semibold">From</th>
              <th className="text-left p-3 pl-10 font-semibold">By</th>
              <th className="p-3 font-semibold">Details</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {!data || data.history.length===0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-400 dark:text-slate-500">No changes recorded yet.</td></tr>
              ) : (
                <>
                  {data.history.map(e=>(
                <>
                  <tr key={`${e.entityType}-${e.id}`} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/60">
                    <td className="p-3 whitespace-nowrap dark:text-slate-300">{new Date(e.changedAt).toLocaleString()}</td>
                    <td className="p-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border capitalize ${actionBadge(e.action)}`}>{e.action}</span>
                      <span className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${e.entityType === "member_due" ? "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900/20 dark:text-sky-300 dark:border-sky-800" : e.entityType === "member" ? "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-300 dark:border-violet-800" : "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"}`}>{e.entityType === "member_due" ? "Due" : e.entityType === "member" ? "Member" : "Txn"}</span>
                    </td>
                    <td className="p-3 font-medium dark:text-white">
                      {summary(e)}
                    </td>
                    <td className="p-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border capitalize ${typeBadgeClass(e)}`}>{entryType(e)}</span>
                    </td>
                    <td className="p-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${e.entityType === "member_due" ? "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900/20 dark:text-sky-300 dark:border-sky-800" : e.entityType === "member" ? "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-300 dark:border-violet-800" : "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"}`}>{e.entityType === "member_due" ? "Member Due" : e.entityType === "member" ? "Member" : "Transaction"}</span>
                    </td>
                    <td className="p-3 pl-10 text-ink/60 dark:text-paper/60">{e.changedBy}</td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button onClick={()=>setDetail(e)} className="h-8 px-3 inline-flex items-center gap-1.5 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 dark:text-white">
                          <EvaIcon name="eye-outline" width={14} height={14} /> Details
                        </button>
                        {e.action==="edited" && (
                          <button onClick={()=>setExpanded(expanded===e.id?null:e.id)} className="h-8 px-2 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 dark:text-white" title="Inline changes">
                            <EvaIcon name={expanded===e.id?"chevron-up-outline":"code-outline"} width={14} height={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expanded===e.id && (
                    <tr key={`${e.entityType}-${e.id}-detail`}>
                       <td colSpan={7} className="p-0">
                        <div className="bg-slate-50 dark:bg-white/5 px-6 py-4">
                          <div className="text-xs font-bold tracking-widest text-slate-500 dark:text-slate-400 mb-2">CHANGED FIELDS</div>
                          {diffList(e).length===0 ? (
                            <div className="text-sm text-slate-400">No field differences recorded.</div>
                          ) : (
                            <div className="space-y-1.5">
                              {diffList(e).map((d,i)=>(
                                <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                                  <span className="font-semibold text-ink dark:text-paper w-24">{d.field}</span>
                                  <span className="px-2 py-0.5 rounded-lg bg-red-50 text-red-700 border border-red-100 line-through decoration-red-300">{d.from || "—"}</span>
                                  <EvaIcon name="arrow-forward-outline" width={14} height={14} />
                                  <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">{d.to || "—"}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
                  ))}
                  {/* Filler rows to keep table height at 8 and pagination pinned */}
                  {Array.from({length: Math.max(0, 8 - data.history.length)}).map((_, i)=>(
                    <tr key={`blank-${i}`} className="h-[44px]" aria-hidden="true"><td colSpan={7} className="p-3"></td></tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="shrink-0 px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap bg-paper dark:bg-[#0a1a12]">
          {data ? (
            <>
              <span className="text-xs text-slate-500 dark:text-slate-400">Page {data.page} of {data.totalPages} • {data.total} total</span>
              <div className="flex items-center gap-1.5">
                <button disabled={page<=1} onClick={()=>setPage(p=>Math.max(1,p-1))} className="h-9 w-9 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg disabled:opacity-40 dark:text-white"><EvaIcon name="chevron-left-outline" width={16} height={16} /></button>
                {Array.from({length: data.totalPages},(_,i)=>i+1)
                  .filter(pn => pn===1 || pn===data.totalPages || Math.abs(pn-data.page)<=1)
                  .map((pn,i,arr)=>{
                    const prev = arr[i-1];
                    return (
                      <span key={pn} className="flex items-center">
                        {prev && pn-prev>1 && <span className="px-1 text-slate-400">…</span>}
                        <button onClick={()=>setPage(pn)} className={`h-9 min-w-9 px-3 rounded-lg text-sm font-semibold border transition ${pn===data.page ? "bg-emerald-600 text-white border-emerald-600 shadow-sm" : "bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"}`}>{pn}</button>
                      </span>
                    );
                  })}
                <button disabled={page>=data.totalPages} onClick={()=>setPage(p=>Math.min(data.totalPages,p+1))} className="h-9 w-9 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg disabled:opacity-40 dark:text-white"><EvaIcon name="chevron-right-outline" width={16} height={16} /></button>
              </div>
            </>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </div>
      </div>
      )}

      {detail && createPortal(
        <div className="fixed inset-0 w-screen h-screen bg-black/50 backdrop-blur-md grid place-items-center p-4 z-[100]" onClick={()=>setDetail(null)}>
          <div onClick={e=>e.stopPropagation()} className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/10 shadow-xl w-full max-w-2xl max-h-[85vh] overflow-auto">
            <div className="sticky top-0 bg-paper dark:bg-[#0a1a12] px-6 py-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold border capitalize ${actionBadge(detail.action)}`}>{detail.action}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${detail.entityType === "member_due" ? "bg-sky-50 text-sky-700 border-sky-200" : detail.entityType === "member" ? "bg-violet-50 text-violet-700 border-violet-200" : "bg-slate-50 text-slate-600 border-slate-200"}`}>{detail.entityType === "member_due" ? "Member Due" : detail.entityType === "member" ? "Member" : "Transaction"}</span>
                  <span className="text-sm font-bold text-ink dark:text-paper">{summary(detail)}</span>
                </div>
                <p className="text-xs text-ink/50 dark:text-paper/50 mt-1">{new Date(detail.changedAt).toLocaleString()} • by {detail.changedBy}</p>
              </div>
              <button onClick={()=>setDetail(null)} className="h-9 w-9 grid place-items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl hover:bg-slate-50 dark:text-white"><EvaIcon name="close-outline" width={18} height={18} /></button>
            </div>
            <div className="p-6 space-y-4">
              {detail.action==="added" && detail.newData && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold tracking-widest text-slate-500">ADDED SNAPSHOT</h4>
                  {detail.entityType === "member" ? (
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-slate-500">Name</span><p className="font-semibold dark:text-white">{detail.newData.name}</p></div>
                      <div><span className="text-slate-500">Year</span><p className="font-semibold dark:text-white">{detail.newData.year}</p></div>
                      <div><span className="text-slate-500">Status</span><p className="font-semibold dark:text-white capitalize">{detail.newData.status}</p></div>
                      <div><span className="text-slate-500">Created</span><p className="dark:text-white">{detail.newData.created_at || detail.newData.createdAt || "—"}</p></div>
                    </div>
                  ) : detail.entityType === "member_due" ? (
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-slate-500">Member</span><p className="font-semibold dark:text-white">{detail.newData.memberName || detail.newData.member_name}</p></div>
                      <div><span className="text-slate-500">Total Dues</span><p className="font-semibold dark:text-white">{fmtAmt(detail.newData.totalDues || detail.newData.total_dues)}</p></div>
                      <div><span className="text-slate-500">Amount Paid</span><p className="font-semibold dark:text-white">{fmtAmt(detail.newData.amountPaid || detail.newData.amount_paid)}</p></div>
                      <div><span className="text-slate-500">Outstanding</span><p className="font-semibold dark:text-white">{fmtAmt(detail.newData.outstandingBalance || detail.newData.outstanding_balance)}</p></div>
                      <div><span className="text-slate-500">Payment Date</span><p className="dark:text-white">{detail.newData.paymentDate || detail.newData.payment_date || "—"}</p></div>
                      <div><span className="text-slate-500">Method</span><p className="dark:text-white">{detail.newData.paymentMethod || detail.newData.payment_method || "—"}</p></div>
                      <div><span className="text-slate-500">Status</span><p className="dark:text-white">{detail.newData.paymentStatus || detail.newData.payment_status || "—"}</p></div>
                      <div><span className="text-slate-500">Voucher</span><p className="dark:text-white">{detail.newData.voucherNo || detail.newData.voucher_no || "—"}</p></div>
                      <div className="col-span-2"><span className="text-slate-500">Remarks</span><p className="dark:text-white">{detail.newData.remarks || "—"}</p></div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-slate-500">Date</span><p className="font-semibold dark:text-white">{getField(detail.newData, "txnDate", "txn_date")}</p></div>
                      <div><span className="text-slate-500">Type</span><p className="font-semibold dark:text-white capitalize">{getField(detail.newData, "type")}</p></div>
                      <div><span className="text-slate-500">Category</span><p className="font-semibold dark:text-white">{getField(detail.newData, "category")}</p></div>
                      <div><span className="text-slate-500">Amount</span><p className="font-semibold dark:text-white">{fmtAmt(getField(detail.newData, "amount"))}</p></div>
                      <div className="col-span-2"><span className="text-slate-500">Description</span><p className="font-medium dark:text-white">{getField(detail.newData, "description") || "—"}</p></div>
                      <div className="col-span-2"><span className="text-slate-500">Remarks</span><p className="dark:text-white">{getField(detail.newData, "remarks") || "—"}</p></div>
                      <div><span className="text-slate-500">Payment</span><p className="dark:text-white">{getField(detail.newData, "paymentMethod", "payment_method") || "—"}</p></div>
                      <div><span className="text-slate-500">Voucher</span><p className="dark:text-white">{getField(detail.newData, "voucherNo", "voucher_no") || "—"}</p></div>
                    </div>
                  )}
                </div>
              )}
              {detail.action==="deleted" && detail.oldData && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold tracking-widest text-red-500">DELETED SNAPSHOT</h4>
                  {detail.entityType === "member" ? (
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-slate-500">Name</span><p className="font-semibold dark:text-white">{detail.oldData.name}</p></div>
                      <div><span className="text-slate-500">Year</span><p className="font-semibold dark:text-white">{detail.oldData.year}</p></div>
                      <div><span className="text-slate-500">Status</span><p className="font-semibold dark:text-white">{detail.oldData.status}</p></div>
                    </div>
                  ) : detail.entityType === "member_due" ? (
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-slate-500">Member</span><p className="font-semibold dark:text-white">{detail.oldData.memberName || detail.oldData.member_name}</p></div>
                      <div><span className="text-slate-500">Amount</span><p className="font-semibold dark:text-white">{fmtAmt(detail.oldData.amountPaid || detail.oldData.amount_paid)}</p></div>
                      <div className="col-span-2"><span className="text-slate-500">Status</span><p className="dark:text-white">{detail.oldData.paymentStatus || detail.oldData.payment_status}</p></div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><span className="text-slate-500">Date</span><p className="font-semibold dark:text-white">{getField(detail.oldData, "txnDate", "txn_date")}</p></div>
                      <div><span className="text-slate-500">Amount</span><p className="font-semibold dark:text-white">{fmtAmt(getField(detail.oldData, "amount"))}</p></div>
                      <div className="col-span-2"><span className="text-slate-500">Category — Description</span><p className="dark:text-white">{getField(detail.oldData, "category")} — {getField(detail.oldData, "description")}</p></div>
                    </div>
                  )}
                </div>
              )}
              {detail.action==="edited" && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold tracking-widest text-slate-500">FIELD CHANGES</h4>
                  {diffList(detail).length===0 ? <p className="text-sm text-slate-400">No differences.</p> : (
                    <div className="space-y-2">
                      {diffList(detail).map((d,i)=>(
                        <div key={i} className="flex flex-wrap items-center gap-2 text-sm p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
                          <span className="font-bold text-ink dark:text-paper w-20">{d.field}</span>
                          <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 line-through text-xs">{d.from || "—"}</span>
                          <EvaIcon name="arrow-forward-outline" width={14} height={14} />
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">{d.to || "—"}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <details className="text-xs">
                    <summary className="cursor-pointer text-ink/60 dark:text-paper/60 hover:text-ink">Show full snapshots</summary>
                    <div className="mt-2 grid grid-cols-2 gap-3">
                      <pre className="bg-slate-900 text-slate-100 p-3 rounded-xl overflow-auto text-[11px] max-h-40">{JSON.stringify(detail.oldData, null, 2)}</pre>
                      <pre className="bg-emerald-900 text-emerald-100 p-3 rounded-xl overflow-auto text-[11px] max-h-40">{JSON.stringify(detail.newData, null, 2)}</pre>
                    </div>
                  </details>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 dark:border-white/5 flex justify-end">
              <button onClick={()=>setDetail(null)} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">Close</button>
            </div>
          </div>
        </div>
        , document.body)}
    </div>
  );
}
