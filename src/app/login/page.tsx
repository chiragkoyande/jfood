import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChefHat, ShieldCheck } from "lucide-react";
import { BRAND, BRAND_MR } from "@/lib/constants";
import { first } from "@/lib/dates";
import { getAuthContext } from "@/lib/auth/server";
import { hasAuthEnv } from "@/lib/auth/env";
import { LoginForm } from "@/components/auth/login-form";
import { Ornament } from "@/components/ui/brand";

export const metadata: Metadata = {
  title: "Staff Login",
};

const PRODUCT_SHOTS = [
  { src: "/products/chakli.webp", alt: "Chakli", name: "चकली" },
  { src: "/products/besan-laddu.webp", alt: "Besan Laddu", name: "बेसन लाडू" },
  { src: "/products/karanji.webp", alt: "Karanji", name: "करंजी" },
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
        <div className="relative">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/jagruti-mark.svg"
              alt=""
              width={56}
              height={56}
              priority
              className="rounded-full ring-1 ring-gold-400/40"
            />
            <div>
              <p className="font-display text-[1.35rem] font-medium leading-none text-gold-100">
                {BRAND.name}
              </p>
              <p className="mt-1.5 text-[0.88rem] text-gold-300/65">
                {BRAND_MR} · Kattrap, Badlapur
              </p>
            </div>
          </div>
          <Ornament className="mt-6" color="gold" />
        </div>

        <div className="relative my-auto max-w-xl py-12">
          <p className="flex items-center gap-2.5 font-mono text-[0.78rem] font-medium tracking-[0.02em] text-gold-300/80">
            <span className="inline-block h-px w-6 bg-gold-400/60" />
            The order book
          </p>
          <h1 className="mt-4 font-display text-[2.9rem] font-medium leading-[1.03] tracking-[-0.025em] text-cream-50 xl:text-[3.6rem]">
            Every Diwali order,
            <span className="block text-gold-200">handled with care.</span>
          </h1>
          <p className="mt-6 max-w-md text-[0.98rem] leading-relaxed text-cream-200/70">
            One quiet place for orders, preparation, payments and customer
            history — built for the Jagruti Foods family, not the public.
          </p>

          <div className="mt-9 flex gap-3">
            {PRODUCT_SHOTS.map((product) => (
              <figure
                key={product.src}
                className="w-[6.4rem] overflow-hidden rounded-[10px] border border-gold-400/25 xl:w-[7.4rem]"
              >
                <div className="relative aspect-square">
                  <Image
                    src={product.src}
                    alt={product.alt}
                    fill
                    sizes="120px"
                    className="object-cover"
                    priority={product.alt === "Chakli"}
                  />
                </div>
                <figcaption className="border-t border-gold-400/20 bg-maroon-900/70 px-2 py-1.5 text-center text-[0.8rem] text-gold-100/85">
                  {product.name}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-[0.8rem] text-cream-200/45">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-3.5 text-gold-400/70" />
            Secure Neon authentication
          </span>
          <span className="inline-flex items-center gap-2">
            <ChefHat className="size-3.5 text-gold-400/70" />
            Internal business tool
          </span>
          <span className="ml-auto font-mono">{BRAND.mobile}</span>
        </div>
      </section>

      <section className="relative flex min-h-dvh flex-col overflow-hidden">
        <div className="relative border-b border-gold-400/20 bg-maroon-950 px-5 pb-6 pt-6 text-cream-50 lg:hidden">
          <div className="relative flex items-center gap-3">
            <Image
              src="/brand/jagruti-mark.svg"
              alt=""
              width={46}
              height={46}
              priority
              className="rounded-full ring-1 ring-gold-400/40"
            />
            <div className="min-w-0">
              <p className="font-display text-[1.15rem] font-medium leading-none text-gold-100">
                {BRAND.name}
              </p>
              <p className="mt-1 text-[0.78rem] text-gold-300/65">
                {BRAND_MR}
              </p>
            </div>
            <span className="ml-auto rounded-[3px] border border-gold-400/35 px-2 py-1 text-[0.72rem] font-semibold uppercase tracking-[0.07em] text-gold-200">
              Staff only
            </span>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8 lg:py-14">
          <div className="w-full max-w-[27rem]">
            <p className="font-mono text-[0.75rem] font-medium uppercase tracking-[0.12em] text-gold-700">
              Welcome back
            </p>
            <h2 className="mt-2 font-display text-[2.35rem] font-medium leading-tight text-maroon-900">
              Staff sign in
            </h2>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-brown-700/75">
              Use the account created for you by the business owner.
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

            <p className="mt-7 text-center text-[0.82rem] leading-relaxed text-brown-700/55">
              Access is restricted to Jagruti Foods staff.
              <br />
              Customer accounts and public ordering are not available.
            </p>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 pb-6 text-center text-[0.78rem] text-brown-700/45">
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
