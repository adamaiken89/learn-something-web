"use client";

import { useEffect, useRef } from "react";
import { SHORTCUTS, type Shortcut, type ShortcutScope } from "./shortcuts";

type ShortcutHandlers = Record<string, (() => void) | undefined>;

/**
 * Single global keydown listener filtered by scope. Mirrors the desktop reader's hook.
 * - Letters/digits are matched case-insensitively.
 * - Symbols (`?`, `=`, `+`, `-`, `Arrow*`, `Escape`) are matched exactly.
 * - Inputs/textareas/contenteditable swallow all matches unless the binding requires mod.
 * - `shift`-flagged bindings (e.g. `?`) only fire when Shift is held.
 */
export function useShortcuts(scope: ShortcutScope, handlers: ShortcutHandlers): void {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    const scopeShortcuts = SHORTCUTS.filter((s) => s.scope === scope);

    const listener = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null;
      const inEditable =
        !!active &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT" ||
          active.getAttribute("role") === "textbox" ||
          active.isContentEditable);

      const hasMod = e.metaKey || e.ctrlKey;
      const hasShift = e.shiftKey;
      const lowerKey = e.key.toLowerCase();

      for (const s of scopeShortcuts) {
        if (s.mod && !hasMod) continue;
        if (!s.mod && hasMod) continue;
        if (s.shift && !hasShift) continue;
        if (inEditable && !s.mod) continue;

        const keyMatch = s.key.length === 1 ? lowerKey === s.key.toLowerCase() : e.key === s.key;
        if (!keyMatch) continue;

        e.preventDefault();
        handlersRef.current[s.id]?.();
        return;
      }
    };

    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [scope]);
}
