export function Shimmer({ className="" }: { className?: string }) {
  return <div className={`animate-pulse bg-slate-200 dark:bg-slate-800 rounded ${className}`} />;
}

export function CardShimmer(){
  return (
    <div className="bg-white dark:bg-[#0a1a12] rounded-2xl border border-slate-200/60 dark:border-slate-800 p-5 space-y-3">
      <Shimmer className="h-4 w-1/2" />
      <Shimmer className="h-6 w-1/3" />
    </div>
  );
}

export function TableShimmer({ rows=5 }:{rows?:number}){
  return (
    <div className="bg-white dark:bg-[#0a1a12] rounded-2xl border border-slate-200/60 dark:border-slate-800 p-4 space-y-3">
      <Shimmer className="h-5 w-32" />
      {Array.from({length:rows}).map((_,i)=>(<Shimmer key={i} className="h-10 w-full" />))}
    </div>
  );
}
