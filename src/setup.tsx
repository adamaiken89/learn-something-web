import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

import { mermaidMockImpl, mermaidMockState, toastMockState } from "./testUtils";

vi.mock("mermaid", () => mermaidMockState);

vi.mock("sonner", () => toastMockState);

vi.mock("react-markdown", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="markdown">{children}</div>
  ),
}));

import "./i18n";

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  localStorage.clear();
  Object.assign(mermaidMockImpl, {
    render: (..._args: unknown[]) =>
      Promise.resolve({ svg: "<svg>mock</svg>" }),
  });
});
