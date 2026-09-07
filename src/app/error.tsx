"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center text-center">
      <div className="text-[48px]">⚠</div>
      <p className="mt-3 text-[15px] font-medium">Something went wrong</p>
      <p className="mt-1 text-[13px] text-muted">{error.message}</p>
      <button
        onClick={reset}
        className="mt-6 rounded-full bg-accent px-6 py-2.5 text-[14px] font-semibold text-accent-fg"
      >
        Try again
      </button>
    </div>
  );
}
