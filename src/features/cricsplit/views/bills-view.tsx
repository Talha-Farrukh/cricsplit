"use client";

import Link from "next/link";
import { CalendarDays, Plus, ReceiptText } from "lucide-react";
import { formatMoney, sum } from "@/lib/cricsplit/calculations";
import type { Bill } from "@/lib/cricsplit/types";
import { BillRow } from "../components/bill-row";
import { EmptyState } from "../components/ui";
import { useCricSplit } from "../state/cricsplit-provider";

function dateLabel(date: string) {
  return new Intl.DateTimeFormat("en-PK", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

function groupBillsByDate(bills: Bill[]) {
  return [...bills]
    .sort((a, b) => b.date.localeCompare(a.date))
    .reduce<Array<{ date: string; bills: Bill[] }>>((groups, bill) => {
      const current = groups[groups.length - 1];

      if (current?.date === bill.date) {
        current.bills.push(bill);
      } else {
        groups.push({ date: bill.date, bills: [bill] });
      }

      return groups;
    }, []);
}

export function BillsView() {
  const { data, people } = useCricSplit();
  const billDays = groupBillsByDate(data.bills);

  return (
    <section className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-black">Bills by day</h2>
          <p className="mt-1 text-sm font-semibold leading-6 text-muted">
            Tap a bill to manage paid, split, copy, WhatsApp, or delete actions.
          </p>
        </div>
        <Link
          href="/bills/new"
          className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-[14px] bg-primary px-3 text-sm font-black text-white shadow-lg shadow-primary/15"
          aria-label="Add bill"
        >
          <Plus size={18} />
          New
        </Link>
      </div>

      {billDays.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No bills yet"
          body="Add a bill on the correct date. Multiple bills can live on the same day."
          action="Add bill"
          onAction={() => {
            window.location.href = "/bills/new";
          }}
        />
      ) : (
        <div className="space-y-6">
          {billDays.map((day) => (
            <section key={day.date} className="space-y-3">
              <div className="flex items-center justify-between rounded-[18px] bg-primary-strong px-4 py-3 text-white">
                <div className="flex items-center gap-2">
                  <CalendarDays size={18} className="text-accent" />
                  <div>
                    <h3 className="font-black">{dateLabel(day.date)}</h3>
                    <p className="text-xs font-semibold text-white/60">
                      {day.bills.length} bill{day.bills.length === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-black">
                  {formatMoney(sum(day.bills.map((bill) => bill.totalAmount)))}
                </span>
              </div>

              {day.bills.map((bill) => (
                <Link key={bill.id} href={`/bills/${bill.id}`} className="block">
                  <BillRow bill={bill} people={people} />
                </Link>
              ))}
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
