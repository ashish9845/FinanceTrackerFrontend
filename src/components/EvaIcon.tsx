import { useEffect, useRef } from "react";
import * as EvaModule from "eva-icons";

type EvaIconProps = {
  name: string;
  width?: number;
  height?: number;
  fill?: string;
  animation?: "zoom" | "pulse" | "shake" | "flip";
  hover?: boolean;
  className?: string;
};

// eva-icons is UMD: may be default export or namespace
const eva: any = (EvaModule as any).default || EvaModule;

export default function EvaIcon({ name, width = 20, height = 20, fill = "currentColor", animation = "pulse", hover = true, className = "" }: EvaIconProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const icons = eva?.icons;
    const icon = icons?.[name];
    if (!icon || typeof icon.toSvg !== "function") {
      // fallback: show text if icon not found
      el.innerHTML = "";
      el.textContent = "•";
      return;
    }
    try {
      const svg = icon.toSvg({
        width,
        height,
        fill,
        animation: animation ? { type: animation, hover, infinite: false } : undefined,
      });
      el.innerHTML = svg;
      // eva's SVG already contains <i class="eva-hover"><svg ...>> when hover:true
      // Ensure container doesn't get extra nesting issues — just set innerHTML
    } catch {
      el.innerHTML = "";
    }
  }, [name, width, height, fill, animation, hover]);

  return (
    <span
      ref={ref}
      className={`inline-flex items-center justify-center transition-transform duration-200 hover:scale-110 ${className}`}
      style={{ width, height, display: "inline-flex", lineHeight: 0 }}
      aria-hidden="true"
    />
  );
}
