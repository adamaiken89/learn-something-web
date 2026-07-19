import type { ReactNode } from "react";

interface PageContentProps {
  children: ReactNode;
  className?: string;
  noPadding?: boolean;
}

export default function PageContent({
  children,
  className = "",
  noPadding = false,
}: PageContentProps) {
  return (
    <main
      data-testid="page-content"
      className={`overflow-y-auto overflow-x-hidden flex-1 flex flex-col min-h-0 ${
        noPadding ? "" : "px-4 md:px-6 py-4 md:py-8"
      } ${className}`}
    >
      {children}
    </main>
  );
}
