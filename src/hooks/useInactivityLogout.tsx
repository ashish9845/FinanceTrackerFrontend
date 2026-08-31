import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { useToastStore } from "../components/Toast";

const TIMEOUT = 900_000; // 15 min
const WARNING_AT = 840_000; // 14 min

export function useInactivityLogout() {
  const navigate = useNavigate();
  const push = useToastStore((s) => s.push);
  const [showWarning, setShowWarning] = useState(false);
  const warningTimerRef = useRef<number | null>(null);
  const logoutTimerRef = useRef<number | null>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const tickingRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (warningTimerRef.current) window.clearTimeout(warningTimerRef.current);
    if (logoutTimerRef.current) window.clearTimeout(logoutTimerRef.current);
    warningTimerRef.current = null;
    logoutTimerRef.current = null;
  }, []);

  const doLogout = useCallback(() => {
    setShowWarning(false);
    clearTimers();
    useAuthStore.getState().logout();
    try {
      localStorage.setItem("logout_event", Date.now().toString());
    } catch {}
    try {
      broadcastRef.current?.postMessage("logout");
    } catch {}
    push("Session expired due to inactivity", "error");
    navigate("/login", { replace: true });
  }, [clearTimers, navigate, push]);

  const resetTimers = useCallback(() => {
    clearTimers();
    setShowWarning(false);
    warningTimerRef.current = window.setTimeout(() => setShowWarning(true), WARNING_AT);
    logoutTimerRef.current = window.setTimeout(() => doLogout(), TIMEOUT);
  }, [clearTimers, doLogout]);

  const handleActivity = useCallback(() => {
    const now = Date.now();
    // throttle to 1s
    if (now - lastActivityRef.current < 1000) return;
    lastActivityRef.current = now;
    try {
      localStorage.setItem("lastActivity", now.toString());
      sessionStorage.setItem("lastActivity", now.toString());
    } catch {}
    try {
      broadcastRef.current?.postMessage("activity");
    } catch {}
    resetTimers();
  }, [resetTimers]);

  const handleActivityThrottled = useCallback(() => {
    if (tickingRef.current) return;
    tickingRef.current = true;
    requestAnimationFrame(() => {
      handleActivity();
      tickingRef.current = false;
    });
  }, [handleActivity]);

  // Setup BroadcastChannel
  useEffect(() => {
    try {
      broadcastRef.current = new BroadcastChannel("auth");
      broadcastRef.current.onmessage = (e) => {
        if (e.data === "logout") {
          setShowWarning(false);
          clearTimers();
          useAuthStore.getState().logout();
          push("Session expired due to inactivity", "error");
          navigate("/login", { replace: true });
        } else if (e.data === "activity") {
          resetTimers();
        }
      };
    } catch {
      broadcastRef.current = null;
    }
    return () => {
      try {
        broadcastRef.current?.close();
      } catch {}
      broadcastRef.current = null;
    };
  }, [clearTimers, navigate, push, resetTimers]);

  // Storage sync for other tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "logout_event") {
        setShowWarning(false);
        clearTimers();
        useAuthStore.getState().logout();
        push("Session expired due to inactivity", "error");
        navigate("/login", { replace: true });
      } else if (e.key === "lastActivity") {
        resetTimers();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [clearTimers, navigate, push, resetTimers]);

  // Main activity listeners + timers
  useEffect(() => {
    const token = useAuthStore.getState().token;
    if (!token) return;

    // Initialize lastActivity
    const now = Date.now();
    lastActivityRef.current = now;
    try {
      const stored = localStorage.getItem("lastActivity");
      if (stored) lastActivityRef.current = Number(stored);
    } catch {}
    resetTimers();

    const events: (keyof WindowEventMap)[] = ["mousedown", "keydown", "touchstart", "scroll"];
    const onPointerMove = () => handleActivityThrottled();

    const onActivity = () => handleActivity();
    const onVisibility = () => {
      if (!document.hidden) handleActivity();
    };

    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }));
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearTimers();
      events.forEach((ev) => window.removeEventListener(ev, onActivity));
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [handleActivity, handleActivityThrottled, resetTimers]);

  const onStay = useCallback(() => {
    setShowWarning(false);
    handleActivity();
  }, [handleActivity]);

  const onLogoutNow = useCallback(() => {
    doLogout();
  }, [doLogout]);

  const modal = showWarning
    ? createPortal(
        <div className="fixed inset-0 w-screen h-screen bg-black/50 backdrop-blur-md grid place-items-center p-4 z-[100]">
          <div className="bg-paper dark:bg-[#0a1a12] rounded-2xl border border-forest/10 dark:border-white/10 shadow-xl w-full max-w-md p-6 text-center">
            <div className="mx-auto h-12 w-12 rounded-full bg-amber-100 dark:bg-amber-900/20 grid place-items-center text-amber-600 dark:text-amber-300 mb-3">!</div>
            <h3 className="text-lg font-extrabold text-ink dark:text-paper">Session expiring soon</h3>
            <p className="text-sm text-ink/60 dark:text-paper/60 mt-1">You’ll be logged out in 1 minute due to inactivity.</p>
            <div className="flex gap-2 justify-center mt-5">
              <button onClick={onStay} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700">Stay logged in</button>
              <button onClick={onLogoutNow} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm font-semibold dark:text-white">Logout now</button>
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  return modal;
}
