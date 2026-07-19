import type { ReactNode } from "react";

interface PageLayoutProps {
  children: ReactNode;
  className?: string;
}

export default function PageLayout({
  children,
  className = "",
}: PageLayoutProps) {
  return (
    <div
      className={`h-screen flex flex-col bg-slate-900 text-slate-100 ${className}`}
    >
      {children}
    </div>
  );
}
