import { vi } from "vitest";

export const mermaidMockImpl = {
  render: (..._args: unknown[]) => Promise.resolve({ svg: "<svg>mock</svg>" }),
};

export const mermaidMockState = {
  default: {
    initialize: (..._args: unknown[]) => {},
    render: (...args: unknown[]) => mermaidMockImpl.render(...args),
  },
};

export const toastCallState = {
  method: "",
  args: [] as unknown[],
};

export const toastMockState = {
  toast: {
    success: (...args: unknown[]) => {
      toastCallState.method = "success";
      toastCallState.args = args;
      return "toast-id";
    },
    error: (...args: unknown[]) => {
      toastCallState.method = "error";
      toastCallState.args = args;
      return "toast-id";
    },
    info: (...args: unknown[]) => {
      toastCallState.method = "info";
      toastCallState.args = args;
      return "toast-id";
    },
    warning: (...args: unknown[]) => {
      toastCallState.method = "warning";
      toastCallState.args = args;
      return "toast-id";
    },
    promise: <T>(
      _promise: Promise<T>,
      msgs: {
        loading: string;
        success: string;
        error: string | (() => string);
      },
    ) => {
      toastCallState.method = "promise";
      toastCallState.args = [msgs];
      return "toast-id";
    },
  },
  Toaster: () => null,
};

export function createMockSupabaseClient() {
  const chainable = new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === "then") return undefined;
        if (prop === "throwOnError") return () => chainable;
        return () => chainable;
      },
    },
  );

  const mockSelect = vi.fn(() => chainable);
  const mockFrom = vi.fn(() => ({ select: mockSelect }));

  return {
    auth: {
      getSession: vi
        .fn()
        .mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi
        .fn()
        .mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signInWithOAuth: vi.fn().mockResolvedValue({ data: null, error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    },
    from: mockFrom,
    channel: vi.fn(() => ({
      on: vi.fn().mockReturnThis(),
      subscribe: vi.fn().mockResolvedValue(undefined),
    })),
    removeChannel: vi.fn(),
  };
}
