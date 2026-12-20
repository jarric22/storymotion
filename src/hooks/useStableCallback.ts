"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * A function that keeps the same identity for the component's whole life
 * but always runs the latest `fn` (the one from the last render). For
 * handlers handed to memoized children, so a change elsewhere doesn't
 * re-render them. Call it from events and effects, never while rendering.
 */
export function useStableCallback<A extends unknown[], R>(
  fn: (...args: A) => R
): (...args: A) => R {
  const latest = useRef(fn);
  useLayoutEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: A) => latest.current(...args), []);
}
