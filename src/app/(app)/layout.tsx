import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/server";
import { getSettings } from "@/lib/data";
import { Sidebar } from "@/components/navigation/sidebar";
import { MobileNav } from "@/components/navigation/mobile-nav";
import { MobileTopBar } from "@/components/navigation/mobile-top-bar";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getAuthContext();
  if (!context) redirect("/login");

  // An authenticated Neon Auth account without a staff profile must never
  // reach the workspace. Redirect instead of rendering an in-place notice:
  // Next.js renders layouts and pages in parallel, so a notice-only layout
  // can still execute and serialise page data. Each page also guards itself.
  if (!context.profile) redirect("/login?error=profile");

  const user = {
    id: context.userId,
    email: context.email,
    profile: context.profile,
  };
  const { settings, logoUrl } = await getSettings();

  return (
    <div className="app-background min-h-dvh">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-maroon-900 px-4 py-2 text-cream-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <Sidebar
        user={user}
        businessName={settings.business_name}
        tagline={settings.tagline}
        logoUrl={logoUrl}
      />
      <MobileTopBar
        user={user}
        businessName={settings.business_name}
        tagline={settings.tagline}
        logoUrl={logoUrl}
      />

      <div className="lg:pl-[17rem]">
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1540px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8"
        >
          {children}
        </main>
      </div>

      <MobileNav
        user={user}
        businessName={settings.business_name}
        tagline={settings.tagline}
        logoUrl={logoUrl}
      />
    </div>
  );
}
