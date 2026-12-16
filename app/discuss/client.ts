import { useEffect, useState, useCallback } from "react";

class Unavailable extends Error {}

export async function request<T>(
  path: string,
  body?: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  const result = await fetch("/api/discussions" + path, {
    cache: "no-store",
    signal,
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if ([401, 403].includes(result.status)) location.reload();
  const data = (await result.json()) as T & { error?: string };
  if (result.status === 400)
    throw new Unavailable(data.error || "This discussion isn’t available.");
  if (!result.ok) throw new Error(data.error || "Please try again.");
  return data;
}
export function failure(e: unknown) {
  return e instanceof Error &&
    !(e instanceof TypeError || e instanceof SyntaxError)
    ? e.message
    : "Couldn’t connect. Please try again.";
}

// Only the current, visible page polls. A new filter or a successful write
// cancels older requests so they cannot replace fresh results.
export function useLive<T>(path: string, interval: number, delay = 0) {
  const [result, setResult] = useState<{
    path: string;
    data?: T;
    error?: string;
    now: number;
  }>();
  const [counter, setCounter] = useState(0);
  const refresh = useCallback(() => setCounter((n) => n + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>,
      pending = false;
    let unavailable = false;
    const load = async () => {
      if (pending || document.hidden || unavailable) return;
      pending = true;
      clearTimeout(timer);
      try {
        const data = await request<T>(path, undefined, controller.signal);
        if (!controller.signal.aborted)
          setResult({ path, data, now: Date.now() });
      } catch (e) {
        // A removed thread must disappear on other devices. Only keep
        // previously loaded messages during a transient connection failure.
        unavailable = e instanceof Unavailable;
        if (!controller.signal.aborted)
          setResult((old) => ({
            path,
            data: !unavailable && old?.path === path ? old.data : undefined,
            error: failure(e),
            now: Date.now(),
          }));
      } finally {
        pending = false;
        if (!controller.signal.aborted && interval && !unavailable)
          timer = setTimeout(load, interval);
      }
    };
    timer = setTimeout(load, delay);
    document.addEventListener("visibilitychange", load);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", load);
      controller.abort();
    };
  }, [counter, path, interval, delay]);
  const active = result?.path === path ? result : null;
  return {
    data: active?.data,
    error: active?.error,
    now: active?.now ?? 0,
    refresh,
  };
}
