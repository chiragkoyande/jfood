import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChefHat, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { first } from "@/lib/dates";
import { getAuthContext } from "@/lib/auth/server";
import { hasAuthEnv } from "@/lib/auth/env";
import { LoginForm } from "@/components/auth/login-form";
import { Ornament } from "@/components/ui/brand";

export const metadata: Metadata = {
  title: "Staff Login",
};

const PRODUCT_SHOTS = [
  { src: "/products/chakli.webp", alt: "Chakli" },
  { src: "/products/besan-laddu.webp", alt: "Besan Laddu" },
  { src: "/products/karanji.webp", alt: "Karanji" },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const requestedNext = first(params.next) ?? "/dashboard";
  const next =
    requestedNext.startsWith("/") && !requestedNext.startsWith("//")
      ? requestedNext
      : "/dashboard";
  const error = first(params.error);
  const configured = hasAuthEnv();

  const context = await getAuthContext();
  if (context?.profile) {
    redirect(next.startsWith("/login") ? "/dashboard" : next);
  }

  return (
    <main className="grid min-h-dvh bg-cream-100 lg:grid-cols-[1.06fr_0.94fr]">
      <section className="relative hidden overflow-hidden bg-maroon-950 px-10 py-10 text-cream-50 lg:flex lg:flex-col xl:px-16 xl:py-14">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_10%,rgba(198,140,51,0.2),transparent_28rem),radial-gradient(circle_at_90%_100%,rgba(217,122,43,0.12),transparent_24rem)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-30 [background-image:url('/brand/pattern.svg')] [background-size:190px]"
        />
        <div
          aria-hidden="true"
          className="absolute -right-32 top-16 size-[28rem] rounded-full border border-gold-500/10"
        />
        <div
          aria-hidden="true"
          className="absolute -right-20 top-28 size-80 rounded-full border border-gold-500/10"
        />

        <div className="relative">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/jagruti-mark.svg"
              alt=""
              width={58}
              height={58}
              priority
              className="rounded-full ring-1 ring-gold-400/30"
            />
            <div>
              <p className="font-display text-xl font-semibold uppercase tracking-[0.13em] text-gold-100">
                {BRAND.name}
              </p>
              <p className="mt-1 text-[0.58rem] font-bold uppercase tracking-[0.2em] text-gold-300/60">
                {BRAND.tagline}
              </p>
            </div>
          </div>
        </div>

        <div className="relative my-auto max-w-xl py-12">
          <p className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.22em] text-gold-300/75">
            <span className="h-px w-8 bg-gold-400/60" />
            Private staff workspace
          </p>
          <h1 className="mt-5 font-display text-[2.7rem] font-semibold leading-[1.06] tracking-[-0.02em] text-cream-50 xl:text-[3.35rem]">
            Every Diwali order,
            <span className="block text-gold-200">handled with care.</span>
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-cream-200/65">
            One calm place for orders, preparation, payments and customer
            history — built for the Jagruti Foods family, not the public.
          </p>

          <div className="mt-8 flex gap-3">
            {PRODUCT_SHOTS.map((product, index) => (
              <div
                key={product.src}
                className={`relative size-20 overflow-hidden rounded-xl border border-gold-400/25 shadow-lg xl:size-24 ${
                  index === 1 ? "translate-y-2" : ""
                }`}
              >
                <Image
                  src={product.src}
                  alt={product.alt}
                  fill
                  sizes="96px"
                  className="object-cover"
                  priority={index === 0}
                />
                <span className="absolute inset-0 bg-gradient-to-t from-maroon-950/25 to-transparent" />
              </div>
            ))}
            <div className="flex w-24 flex-col justify-center rounded-xl border border-gold-400/20 bg-white/[0.04] px-3 backdrop-blur">
              <p className="font-display text-lg font-semibold text-gold-200">
                6
              </p>
              <p className="text-[0.6rem] uppercase leading-tight tracking-wider text-cream-200/50">
                homemade
                <br />
                favourites
              </p>
            </div>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-[0.68rem] text-cream-200/45">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-3.5 text-gold-400/70" />
            Secure Neon authentication
          </span>
          <span className="inline-flex items-center gap-2">
            <ChefHat className="size-3.5 text-gold-400/70" />
            Internal business tool
          </span>
          <span className="ml-auto">{BRAND.mobile}</span>
        </div>
      </section>

      <section className="relative flex min-h-dvh flex-col overflow-hidden">
        <div className="relative bg-maroon-950 px-5 pb-9 pt-7 text-cream-50 lg:hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-25 [background-image:url('/brand/pattern.svg')] [background-size:150px]"
          />
          <div className="relative flex items-center gap-3">
            <Image
              src="/brand/jagruti-mark.svg"
              alt=""
              width={48}
              height={48}
              priority
              className="rounded-full ring-1 ring-gold-400/30"
            />
            <div>
              <p className="font-display text-lg font-semibold uppercase tracking-[0.12em] text-gold-100">
                {BRAND.name}
              </p>
              <p className="text-[0.54rem] font-bold uppercase tracking-[0.18em] text-gold-300/60">
                {BRAND.tagline}
              </p>
            </div>
            <span className="ml-auto rounded-full border border-gold-400/25 bg-gold-400/10 px-2.5 py-1 text-[0.56rem] font-bold uppercase tracking-wider text-gold-200">
              Staff only
            </span>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:py-14">
          <div className="w-full max-w-[27rem]">
            <div className="mb-7 hidden lg:block">
              <span className="flex size-12 items-center justify-center rounded-2xl border border-gold-500/30 bg-gold-50 text-gold-700">
                <LockKeyhole className="size-5" />
              </span>
            </div>
            <p className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-gold-700">
              <Sparkles className="size-3.5" />
              Welcome back
            </p>
            <h2 className="mt-2 font-display text-[2rem] font-semibold leading-tight tracking-[-0.02em] text-maroon-900">
              Staff sign in
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-brown-700/70">
              Sign in with the account created for you by the business owner.
            </p>

            <Ornament className="my-6" color="gold" />

            <LoginForm
              next={next}
              initialError={
                error === "profile"
                  ? "That account is not on the staff allowlist. Ask the owner to add your email under Business Settings → Team access."
                  : undefined
              }
              configured={configured}
            />

            <p className="mt-7 text-center text-[0.68rem] leading-relaxed text-brown-700/50">
              Access is restricted to Jagruti Foods staff.
              <br />
              Customer accounts and public ordering are not available.
            </p>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 pb-6 text-center text-[0.66rem] text-brown-700/45">
          <span>© {new Date().getFullYear()} {BRAND.name}</span>
          <Link
            href={`tel:${BRAND.mobile}`}
            className="hover:text-maroon-800 hover:underline"
          >
            Access help: {BRAND.mobile}
          </Link>
        </footer>
      </section>
    </main>
  );
}
