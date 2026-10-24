import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/server";
import { isUuid, getQuickCustomerOrders } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const context = await getAuthContext();
  if (!context?.profile) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid customer" }, { status: 400 });
  }

  try {
    const data = await getQuickCustomerOrders(id);
    if (!data.customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }
    return NextResponse.json({
      customer: data.customer,
      orders: data.orders.map((order) => ({
        id: order.id,
        order_number: order.order_number,
        order_date: order.order_date,
        delivery_date: order.delivery_date,
        status: order.status,
        payment_status: order.payment_status,
        total: order.total,
        total_kg: order.total_kg,
        product_names: order.product_names,
      })),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load customer history." },
      { status: 500 },
    );
  }
}
