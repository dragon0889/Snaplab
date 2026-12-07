"use client";

import { useEffect, useRef } from "react";

/** Repeated so a program flashed or restarted after the last change still learns the current state. */
const RESEND_MS = 1000;

/** Keeps the board informed of a value that stays true until it changes (e.g. the hand gesture). */
export function useBoardState(line: string, send?: (line: string) => void) {
  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });
  const connected = Boolean(send);
  useEffect(() => {
    if (!connected) return;
    sendRef.current?.(line);
    const id = setInterval(() => sendRef.current?.(line), RESEND_MS);
    return () => clearInterval(id);
  }, [line, connected]);
}
