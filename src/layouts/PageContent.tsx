import type { ReactNode } from "react";

interface PageContentProps {
  children: ReactNode;
  className?: string;
}

export default function PageContent({
  children,
  className = "",
}: PageContentProps) {
  return (
    <main
      data-testid="page-content"
      className={`overflow-y-auto overflow-x-hidden flex-1 flex flex-col px-4 md:px-6 py-4 md:py-8 min-h-0 ${className}`}
    >
      {children}
    </main>
  );
}
