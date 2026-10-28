import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  CalendarDays,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getFestivalCutoffs, getSettings, getTeamMembers } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { formatDate } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, RoleBadge } from "@/components/ui/badge";
import { BusinessSettingsForm } from "@/components/settings/business-settings-form";
import { AddTeamMemberDialog } from "@/components/settings/add-team-member-dialog";
import { TeamMemberRoleSelect } from "@/components/settings/team-member-role-select";
import { FestivalCutoffManager } from "@/components/settings/festival-cutoff-manager";
import { displayPhone, getInitials } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Business settings",
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireProfile();
  const isAdmin = user.profile.role === "admin";
  const { settings, logoUrl, error } = await getSettings();
  const [team, cutoffs] = await Promise.all([
    isAdmin ? getTeamMembers() : Promise.resolve([]),
    getFestivalCutoffs(),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Business settings"
        description="The identity printed on orders and receipts, plus who can access this private workspace."
        actions={
          isAdmin ? (
            <Link
              href="/products"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <Building2 className="size-4" /> Products & prices
            </Link>
          ) : (
            <Badge className="border-cream-300 bg-cream-100 text-brown-700">
              <Lock className="size-3" /> Read-only access
            </Badge>
          )
        }
      />

      {error ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          Business settings could not be loaded from the database, so the
          defaults are shown. Apply the database migration or check the
          connection.
        </p>
      ) : null}

      {!isAdmin ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-gold-500/25 bg-gold-50/60 px-4 py-3 text-xs leading-relaxed text-brown-700">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
          <p>
            You are signed in as staff. Business details, branding and team
            access can only be changed by an admin.
          </p>
        </div>
      ) : null}

      <Card>
        <CardHeader
          title="Business identity"
          description="Shown in the sidebar, on printed orders and receipts, and in WhatsApp order updates."
          icon={<Building2 className="size-4" />}
          action={
            isAdmin ? (
              <Badge className="border-gold-600/50 text-gold-800">
                Editable
              </Badge>
            ) : null
          }
        />
        <CardBody>
          {isAdmin ? (
            <BusinessSettingsForm settings={settings} logoUrl={logoUrl} />
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <span className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gold-500/30 bg-cream-100">
                  {logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logoUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <Building2 className="size-6 text-gold-600/60" />
                  )}
                </span>
                <div>
                  <p className="font-display text-xl font-semibold text-maroon-900">
                    {settings.business_name}
                  </p>
                  <p className="text-[0.88rem] font-semibold text-gold-700">
                    {settings.tagline}
                  </p>
                </div>
              </div>

              <dl className="grid gap-3 sm:grid-cols-2">
                <ReadOnlyRow
                  icon={<Phone className="size-3.5" />}
                  label="Mobile"
                  value={displayPhone(settings.mobile)}
                />
                <ReadOnlyRow
                  icon={<MessageCircle className="size-3.5" />}
                  label="WhatsApp"
                  value={displayPhone(settings.whatsapp)}
                />
                <ReadOnlyRow
                  icon={<MapPin className="size-3.5" />}
                  label="Address"
                  value={settings.address}
                  className="sm:col-span-2"
                />
                <ReadOnlyRow
                  icon={<Mail className="size-3.5" />}
                  label="Receipt note"
                  value={settings.receipt_note}
                  className="sm:col-span-2"
                />
                <ReadOnlyRow
                  icon={<KeyRound className="size-3.5" />}
                  label="Storage terms"
                  value={settings.receipt_terms}
                  className="sm:col-span-2"
                />
              </dl>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Festival cut-offs"
          description="Order-by dates for Diwali, Ganpati and other batches. Shown on the kitchen board and the public request form."
          icon={<CalendarDays className="size-4" />}
          action={
            isAdmin ? (
              <Badge className="border-gold-600/50 text-gold-800">Admin</Badge>
            ) : null
          }
        />
        <CardBody>
          <FestivalCutoffManager cutoffs={cutoffs} canManage={isAdmin} />
        </CardBody>
      </Card>

      {isAdmin ? (
        <>
          <Card className="overflow-hidden">
            <CardHeader
              title="Team access"
              description="Only these accounts can sign in. Customer records never create customer logins."
              icon={<Users className="size-4" />}
              action={<AddTeamMemberDialog />}
            />

            <div className="mx-4 mb-3 mt-4 flex items-start gap-2.5 rounded-lg border border-gold-500/25 bg-gold-50/70 px-3.5 py-3 text-xs leading-relaxed text-brown-700 sm:mx-5">
              <KeyRound className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
              <p>
                New members are created in Neon Auth and added to the staff
                allowlist in one step. A Neon Auth account on its own grants no
                workspace access.
              </p>
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Member</th>
                    <th scope="col">Role</th>
                    <th scope="col">Joined</th>
                    <th scope="col" className="text-right">
                      Access
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {team.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gold-500/20 bg-cream-100 text-[0.88rem] font-bold text-maroon-800">
                            {getInitials(member.full_name)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-maroon-900">
                              {member.full_name}
                            </p>
                            <p className="text-[0.78rem] text-brown-700/45">
                              {member.user_id === user.id
                                ? "Signed in now"
                                : "Staff account"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <RoleBadge role={member.role} />
                      </td>
                      <td className="text-[0.9rem] text-brown-700/65">
                        {formatDate(member.created_at)}
                      </td>
                      <td>
                        <div className="flex justify-end">
                          <TeamMemberRoleSelect
                            profileId={member.id}
                            name={member.full_name}
                            role={member.role}
                            isSelf={member.user_id === user.id}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-cream-200 md:hidden">
              {team.map((member) => (
                <article key={member.id} className="px-4 py-4">
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold-500/20 bg-cream-100 text-xs font-bold text-maroon-800">
                      {getInitials(member.full_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-maroon-900">
                        {member.full_name}
                      </p>
                      <p className="mt-0.5 text-[0.8rem] text-brown-700/50">
                        Joined {formatDate(member.created_at)}
                      </p>
                    </div>
                    <RoleBadge role={member.role} />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-cream-200 bg-cream-50/70 px-3 py-2">
                    <span className="text-[0.8rem] font-semibold text-brown-700/55">
                      Change role
                    </span>
                    <TeamMemberRoleSelect
                      profileId={member.id}
                      name={member.full_name}
                      role={member.role}
                      isSelf={member.user_id === user.id}
                    />
                  </div>
                </article>
              ))}
            </div>

            <CardBody className="border-t border-cream-200/80 bg-cream-100/40 py-3">
              <p className="text-[0.8rem] leading-relaxed text-brown-700/55">
                At least one admin must remain. You cannot remove your own admin
                access. Roles are synchronised between Neon Auth and the staff
                allowlist.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Security posture"
              description="How this workspace keeps business data private."
              icon={<ShieldCheck className="size-4" />}
            />
            <CardBody className="grid gap-x-6 gap-y-5 sm:grid-cols-3">
              <SecurityPoint
                icon={<Lock className="size-4" />}
                title="Server-side authorization"
                text="Every page, API route and Server Action re-checks the staff allowlist. Database credentials never reach the browser and anonymous requests receive nothing."
              />
              <SecurityPoint
                icon={<Users className="size-4" />}
                title="No customer signups"
                text="Customers are business records, not users. The public request form creates an inbox item for staff review — it never creates an account, cart or live order."
              />
              <SecurityPoint
                icon={<CalendarDays className="size-4" />}
                title="Frozen order history"
                text="Saved order items keep their original product name and rate. Product price changes never rewrite past orders."
              />
            </CardBody>
          </Card>
        </>
      ) : null}
    </div>
  );
}

function ReadOnlyRow({
  icon,
  label,
  value,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-lg border border-cream-200 bg-cream-50/70 px-3.5 py-3 ${className ?? ""}`}
    >
      <span className="mt-0.5 text-gold-700">{icon}</span>
      <div className="min-w-0">
        <dt className="text-[0.78rem] font-medium text-brown-700/45">
          {label}
        </dt>
        <dd className="mt-0.5 whitespace-pre-line text-[0.9rem] leading-relaxed text-brown-800">
          {value}
        </dd>
      </div>
    </div>
  );
}

function SecurityPoint({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="border-t border-maroon-900/15 pt-3">
      <p className="flex items-center gap-2 text-[0.95rem] font-medium text-maroon-900">
        <span className="text-gold-700">{icon}</span>
        {title}
      </p>
      <p className="mt-1.5 text-[0.88rem] leading-relaxed text-brown-700/60">
        {text}
      </p>
    </div>
  );
}
