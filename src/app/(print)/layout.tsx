import { requireProfile } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

/**
 * Print views are outside the `(app)` layout, so they need their own guard.
 * Middleware checks the auth session; this additionally requires a staff
 * profile before any order or report data is rendered.
 */
export default async function PrintLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireProfile();
  return children;
}
