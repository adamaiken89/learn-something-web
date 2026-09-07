import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center text-center">
      <div className="text-[48px] font-bold tabular-nums">404</div>
      <p className="mt-2 text-[15px] text-muted">Page not found</p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-accent px-6 py-2.5 text-[14px] font-semibold text-accent-fg"
      >
        Go home
      </Link>
    </div>
  );
}
