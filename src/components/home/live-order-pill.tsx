"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useCart } from "@/lib/cart/store";
import { getDishPhoto, isUploadedPhoto } from "@/lib/data/dish-photos";
import type { LiveOrder } from "@/lib/data/orders";
import type { OrderStatus } from "@/lib/data/types";
import { deliveryLine, orderPromise, type Batch } from "@/lib/delivery";
import { formatOrderNumber, isActiveStatus, statusBadge } from "@/lib/orders/status";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/** How long a just-delivered / just-cancelled order stays on the pill before it goes. */
const FINAL_MS = 6000;

/**
 * Home's live order pill (11 Dec 2026): while an order is on its way, a
 * small lit bar floats above the tab bar — "Order #12 · Confirmed",
 * "Delivery by 8:10 PM" — and taps through to the ticket (several → the
 * Orders list). Follows the orders over Realtime (status, Late +N moves);
 * once one is delivered or cancelled it says so for a moment, then goes.
 * The cart bar takes the same spot, so the pill steps aside while the cart
 * has something in it.
 */
export function LiveOrderPill({
  userId,
  orders: initialOrders,
  batches,
}: {
  userId: string;
  orders: LiveOrder[];
  /** Today's delivery batches of the restaurants these orders are from. */
  batches: Batch[];
}) {
  const cart = useCart();
  const [orders, setOrders] = useState(initialOrders);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`live-orders-${userId}`)
      .on<{ id: string; status: OrderStatus; promised_at: string | null; batch_id: string | null }>(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `user_id=eq.${userId}` },
        ({ new: row }) =>
          setOrders((list) =>
            list.map((o) =>
              o.id === row.id ? { ...o, status: row.status, promisedAt: row.promised_at, batchId: row.batch_id } : o,
            ),
          ),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  // A finished order says "Delivered" / "Cancelled" for a moment, then leaves.
  const finished = orders.filter((o) => !isActiveStatus(o.status)).map((o) => o.id).join();
  useEffect(() => {
    if (!finished) return;
    const ids = finished.split(",");
    const timer = setTimeout(() => setOrders((list) => list.filter((o) => !ids.includes(o.id))), FINAL_MS);
    return () => clearTimeout(timer);
  }, [finished]);

  if (orders.length === 0 || cart.lines.length > 0) return null;

  const live = orders.filter((o) => isActiveStatus(o.status));
  // A just-finished order is shown first, so its "Delivered" moment isn't hidden behind another order.
  const first = orders.find((o) => !isActiveStatus(o.status)) ?? live[0];
  const many = live.length > 1 && isActiveStatus(first.status);
  const promise = orderPromise(first, batches.find((b) => b.id === first.batchId) ?? null);
  const line = promise ? deliveryLine(promise) : null;
  const photo = first.dishNames.map((d) => getDishPhoto(first.restaurantName, d)).find(Boolean);

  const title = many ? `${live.length} orders on the way` : `Order ${formatOrderNumber(first.dailyNumber)} · ${statusBadge(first.status).label}`;
  const sub =
    first.status === "delivered"
      ? "At the gate. Enjoy!"
      : first.status === "cancelled"
        ? "This order was cancelled"
        : line
          ? `${many ? "Next: " : ""}${line.lead} ${line.time}`
          : "Delivery time coming soon";

  return (
    <>
      {/* Room at the foot of the page so nothing hides behind the pill. */}
      <div className="h-20" aria-hidden="true" />
      <div className="animate-slide-up-in fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.5rem)] z-20 mx-auto w-full max-w-md px-4">
        <Link
          href={many ? "/orders" : `/orders/${first.id}`}
          transitionTypes={["nav-forward"]}
          aria-label={`${title}. ${sub}. Track order`}
          className="pressable surface-hero glow-hero flex items-center gap-3 rounded-full bg-hero p-2 pl-2 text-hero-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/80"
        >
          <span className="relative shrink-0" aria-hidden="true">
            <span className="relative flex size-11 items-center justify-center overflow-hidden rounded-full bg-hero-foreground/15 font-heading text-lg font-bold">
              {photo ? (
                <Image src={photo} alt="" fill sizes="44px" unoptimized={isUploadedPhoto(photo)} className="object-cover" />
              ) : (
                first.restaurantName.trim().charAt(0)
              )}
            </span>
            {/* The "live" dot: a soft ping while the order is on its way. */}
            {isActiveStatus(first.status) && (
              <span className="absolute -top-0.5 -right-0.5 flex size-3.5">
                <span className="absolute inset-0 rounded-full bg-hero-success opacity-60 motion-safe:animate-ping" />
                <span className="relative size-3.5 rounded-full bg-hero-success ring-2 ring-hero" />
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold">{title}</span>
            <span
              className={cn(
                "block truncate text-sm tabular-nums",
                first.status === "delivered" ? "text-hero-success" : first.status === "cancelled" ? "text-hero-danger" : "text-hero-foreground/85",
              )}
            >
              {sub}
            </span>
          </span>
          <span className="surface-primary flex h-11 shrink-0 items-center gap-1 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground">
            {many ? "View" : "Track"}
            <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </>
  );
}
