import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/server";
import { searchCustomers } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = await getAuthContext();
  if (!context?.profile) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const limit = Number(searchParams.get("limit") ?? 8);

  try {
    const customers = await searchCustomers(query, limit);
    return NextResponse.json({ customers });
  } catch {
    return NextResponse.json(
      { error: "Unable to search customers." },
      { status: 500 },
    );
  }
}
