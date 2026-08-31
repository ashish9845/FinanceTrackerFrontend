import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import EvaIcon from "./EvaIcon";

type DropdownProps = {
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: React.ReactNode;
  className?: string;
  size?: "default" | "compact";
  columns?: 1 | 2;
} & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "value" | "onChange" | "size" | "children" | "className">;

export default function Dropdown({
  value,
  onChange,
  children,
  className = "",
  size = "default",
  columns = 1,
  ...rest
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<{ top: number; bottom: number; left: number; width: number } | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const sizeClass = size === "compact" ? "py-2.5" : "py-3";
  const valStr = String(value ?? "");

  // Correctly parse options - React.Children.toArray flattens fragments and arrays
  const childArray = React.Children.toArray(children) as any[];
  const optionsList: { value: string; label: string }[] = [];
  childArray.forEach((ch: any) => {
    if (!ch) return;
    // Direct option
    if (ch.type === "option") {
      const v = ch.props.value != null ? String(ch.props.value) : String(ch.props.children ?? "");
      const label = String(ch.props.children ?? v);
      optionsList.push({ value: v, label });
    } else if (Array.isArray(ch)) {
      // Should not happen as toArray flattens, but handle
      ch.forEach((ic: any) => {
        if (ic && ic.type === "option") {
          const v = ic.props.value != null ? String(ic.props.value) : String(ic.props.children ?? "");
          const label = String(ic.props.children ?? v);
          optionsList.push({ value: v, label });
        }
      });
    } else if (ch.props?.children) {
      // Fragment with children
      const inner = React.Children.toArray(ch.props.children) as any[];
      inner.forEach((ic: any) => {
        if (ic && ic.type === "option") {
          const v = ic.props.value != null ? String(ic.props.value) : String(ic.props.children ?? "");
          const label = String(ic.props.children ?? v);
          optionsList.push({ value: v, label });
        }
      });
    }
  });

  const selectedLabel = optionsList.find((o) => o.value === valStr)?.label ?? valStr;
  const isMonthDropdown = optionsList.length >= 12 && optionsList.some((o) => ["January","February","March"].includes(o.label));

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ref.current && !ref.current.contains(t) && menuRef.current && !menuRef.current.contains(t)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onScrollOrResize = () => setOpen(false);
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", esc as any);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", esc as any);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, []);

  useLayoutEffect(() => {
    if (!open || !anchor || !menuRef.current) return;
    const h = menuRef.current.offsetHeight;
    const vh = window.innerHeight;
    let top = anchor.bottom + 8;
    if (top + h > vh - 8) {
      top = anchor.top - h - 8;
      if (top < 8) top = 8;
    }
    setPos({ top, left: anchor.left, width: anchor.width });
  }, [open, anchor]);

  const handleSelect = (val: string) => {
    const synthetic = { target: { value: val } } as unknown as React.ChangeEvent<HTMLSelectElement>;
    onChange(synthetic);
    setOpen(false);
  };

  const isAmber = className.includes("border-amber");
  const layoutClasses = className
    .split(" ")
    .filter((c) => c.startsWith("mt-") || c.startsWith("w-") || c === "mt-1.5" || c === "w-full" || c === "w-auto")
    .join(" ");
  const buttonExtra = className
    .split(" ")
    .filter((c) => !c.startsWith("mt-") && c !== "w-full" && c !== "w-auto")
    .join(" ");

  const buttonBase =
    "w-full border rounded-xl pl-3.5 pr-3.5 text-left flex items-center justify-between gap-2 outline-none transition dark:text-white " +
    sizeClass +
    " " +
    (isAmber
      ? "border-amber-300 dark:border-amber-700 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:border-amber-400 focus:ring-2 focus:ring-amber-500/20"
      : "border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 focus:bg-white dark:focus:bg-[#0a1a12] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20");

  return (
    <div ref={ref} className={`relative ${layoutClasses}`.trim()}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next && btnRef.current) {
            const r = btnRef.current.getBoundingClientRect();
            const a = { top: r.top, bottom: r.bottom, left: r.left, width: r.width };
            setAnchor(a);
            setPos({ top: r.bottom + 8, left: r.left, width: r.width });
          }
        }}
        className={`${buttonBase} ${buttonExtra} ${open ? "border-emerald-500 ring-2 ring-emerald-500/20 bg-white dark:bg-[#0a1a12]" : ""}`.trim()}
        aria-haspopup="listbox"
        aria-expanded={open}
        {...(rest as any)}
      >
        <span className="truncate text-sm font-medium">{selectedLabel || "—"}</span>
        <span className={`shrink-0 text-ink/40 dark:text-paper/40 transition-transform ${open ? "rotate-180" : ""}`}>
          <EvaIcon name="chevron-down-outline" width={18} height={18} />
        </span>
      </button>
      {open && pos && createPortal(
        <div ref={menuRef} style={{ position: "fixed", top: pos.top, left: pos.left, minWidth: pos.width }} className={`z-[200] min-w-full w-max bg-white/95 dark:bg-[#0a1a12]/95 backdrop-blur-xl border border-forest/10 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden p-1.5 ${columns===2 ? "max-w-[420px]" : "max-w-[280px]"}`}>
          {optionsList.length === 0 ? (
            <div className="px-3.5 py-2.5 text-sm text-slate-400">No options</div>
          ) : isMonthDropdown ? (
            <div className="space-y-2">
              {optionsList.filter(o=>o.value==="All").map(opt=>{
                const isSelected = opt.value === valStr;
                return (
                  <button key={opt.value} type="button" onClick={()=>handleSelect(opt.value)} className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 transition ${isSelected ? "bg-forest text-white shadow-sm" : "bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-forest/5"}`}>
                    <span>{opt.label}</span>{isSelected && <EvaIcon name="checkmark-outline" width={16} height={16} />}
                  </button>
                );
              })}
              <div className="grid grid-cols-3 gap-2 justify-items-center">
                {optionsList.filter(o=>o.value!=="All").map(opt=>{
                  const isSelected = opt.value === valStr;
                  const short = opt.label.slice(0,3);
                  return (
                    <button key={opt.value} type="button" onClick={()=>handleSelect(opt.value)} className={`h-10 w-10 rounded-full flex items-center justify-center text-xs font-bold transition ${isSelected ? "bg-forest text-white shadow-md scale-105" : "bg-white dark:bg-white/[0.07] border border-slate-100 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-forest/5 dark:hover:bg-white/10 hover:border-forest/20 hover:text-forest"}`}>
                      {short}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : columns===2 ? (
            <div className="space-y-1.5">
              {optionsList.filter(o=>o.value==="All").map(opt=>{
                const isSelected = opt.value === valStr;
                return (
                  <button key={opt.value} type="button" onClick={()=>handleSelect(opt.value)} className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 transition ${isSelected ? "bg-forest text-white shadow-sm" : "bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-forest/5"}`}>
                    <span>{opt.label}</span>{isSelected && <EvaIcon name="checkmark-outline" width={16} height={16} />}
                  </button>
                );
              })}
              <div className="grid grid-cols-2 gap-1.5 max-h-[300px] overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pr-1">
                {optionsList.filter(o=>o.value!=="All").map(opt=>{
                  const isSelected = opt.value === valStr;
                  return (
                    <button key={opt.value} type="button" onClick={()=>handleSelect(opt.value)} className={`text-left px-3 py-2.5 rounded-xl text-sm flex items-center justify-between gap-2 transition ${isSelected ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800 shadow-sm" : "bg-white dark:bg-white/[0.07] border border-slate-100 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-forest/5 dark:hover:bg-white/10"}`}>
                      <span className="truncate">{opt.label}</span>
                      {isSelected && <EvaIcon name="checkmark-outline" width={14} height={14} className="shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="max-h-[320px] overflow-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden space-y-0.5">
              {optionsList.map((opt) => {
                const isSelected = opt.value === valStr;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm flex items-center justify-between gap-2 mx-0.5 transition ${
                      isSelected ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 font-semibold shadow-sm" : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5"
                    }`}
                  >
                    <span className="whitespace-nowrap">{opt.label}</span>
                    {isSelected && <EvaIcon name="checkmark-outline" width={16} height={16} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        , document.body)}
    </div>
  );
}
