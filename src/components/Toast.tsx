import { create } from "zustand";
import { useEffect } from "react";

type Toast = { id: number; message: string; type: "success" | "error" | "info" };
type Store = { toasts: Toast[]; push: (m:string,t?:Toast["type"])=>void; remove:(id:number)=>void };

export const useToastStore = create<Store>((set)=> ({
  toasts: [],
  push: (message, type="info")=> set(s=> ({ toasts: [...s.toasts, { id: Date.now()+Math.random(), message, type }] })),
  remove: (id)=> set(s=> ({ toasts: s.toasts.filter(t=>t.id!==id)})),
}));

export function ToastContainer(){
  const { toasts, remove } = useToastStore();
  useEffect(()=>{
    if(toasts.length===0) return;
    const id = toasts[toasts.length-1].id;
    const t = setTimeout(()=> remove(id), 3000);
    return ()=> clearTimeout(t);
  },[toasts]);
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map(t=>(
        <div key={t.id} className={`px-4 py-3 rounded-xl shadow-sm border text-sm font-medium backdrop-blur flex items-center gap-2 ${t.type==='success'?'bg-emerald-600 text-white border-emerald-700': t.type==='error'?'bg-red-600 text-white border-red-700':'bg-slate-900 text-white border-slate-800'}`}>
          <span>{t.message}</span>
          <button onClick={()=>remove(t.id)} className="ml-2 opacity-70 hover:opacity-100">×</button>
        </div>
      ))}
    </div>
  );
}
