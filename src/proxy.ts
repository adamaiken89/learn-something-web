import { updateSession } from "@/lib/supabase/middleware";

export async function proxy(request: Parameters<typeof updateSession>[0]) {
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|content/|.*\\.(?:svg|png|jpg|ico|json|webmanifest)$).*)"],
};
