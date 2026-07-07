import { beforeEach, describe, expect, test } from "vitest";

import { usePomodoroStore } from "./pomodoroStore";

beforeEach(() => {
  localStorage.clear();
  usePomodoroStore.setState(usePomodoroStore.getInitialState());
});

describe("pomodoroStore", () => {
  test("default state is idle with 25min remaining", () => {
    const s = usePomodoroStore.getState();
    expect(s.status).toBe("idle");
    expect(s.mode).toBe("focus");
    expect(s.remaining).toBe(25 * 60);
    expect(s.intervalId).toBeNull();
    expect(s.completedSessions).toBe(0);
  });

  test("start sets running state", () => {
    const s = usePomodoroStore.getState();
    s.start();
    const state = usePomodoroStore.getState();
    expect(state.status).toBe("running");
    expect(state.remaining).toBe(25 * 60);
    expect(state.intervalId).not.toBeNull();
  });

  test("start -> pause sets paused state", () => {
    usePomodoroStore.getState().start();
    usePomodoroStore.getState().pause();
    const s = usePomodoroStore.getState();
    expect(s.status).toBe("paused");
    expect(s.intervalId).toBeNull();
  });

  test("start -> pause -> resume resumes running", () => {
    usePomodoroStore.getState().start();
    usePomodoroStore.getState().pause();
    usePomodoroStore.getState().resume();
    const s = usePomodoroStore.getState();
    expect(s.status).toBe("running");
    expect(s.intervalId).not.toBeNull();
  });

  test("stop resets to idle", () => {
    usePomodoroStore.getState().start();
    usePomodoroStore.getState().stop();
    const s = usePomodoroStore.getState();
    expect(s.status).toBe("idle");
    expect(s.remaining).toBe(25 * 60);
    expect(s.intervalId).toBeNull();
  });

  test("reset reverts to initial state", () => {
    usePomodoroStore.getState().start();
    usePomodoroStore.getState().reset();
    const s = usePomodoroStore.getState();
    expect(s.status).toBe("idle");
    expect(s.remaining).toBe(25 * 60);
    expect(s.mode).toBe("focus");
  });
});
