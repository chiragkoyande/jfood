import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth/config";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

/**
 * The Neon Auth proxy is reachable so staff can sign in, but the app never
 * exposes self-service signup or the auth admin API to the browser. Team
 * accounts are created by Server Actions that call the auth service directly.
 */
function isBlockedPath(path: string[]): boolean {
  const first = path[0]?.toLowerCase();
  return first === "sign-up" || first === "admin";
}

async function handle(
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH",
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const { path } = await context.params;

  if (isBlockedPath(path)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const handlers = getAuth().handler();
  return handlers[method](request, context);
}

export function GET(request: Request, context: RouteContext) {
  return handle("GET", request, context);
}

export function POST(request: Request, context: RouteContext) {
  return handle("POST", request, context);
}

export function PUT(request: Request, context: RouteContext) {
  return handle("PUT", request, context);
}

export function DELETE(request: Request, context: RouteContext) {
  return handle("DELETE", request, context);
}

export function PATCH(request: Request, context: RouteContext) {
  return handle("PATCH", request, context);
}
