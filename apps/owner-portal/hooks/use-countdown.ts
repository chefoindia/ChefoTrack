import { useCallback, useEffect, useState } from "react";

/** Seconds left until a deadline; `start(s)` (re)arms it. Used for "Resend code in 42 s". */
export function useCountdown() {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [until]);
  const start = useCallback((seconds: number) => {
    const n = Date.now();
    setNow(n);
    setUntil(n + Math.max(0, seconds) * 1000);
  }, []);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return { left, start, running: left > 0 };
}
