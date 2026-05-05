"use client";

import { CalendarDays } from "lucide-react";
import {
  formatMoney,
  getPaidTotal,
  getSplitTotal,
} from "@/lib/cricsplit/calculations";
import type { Bill, Person } from "@/lib/cricsplit/types";

function personName(people: Person[], personId: string) {
  return people.find((person) => person.id === personId)?.name ?? "Unknown";
}

export function BillRow({ bill, people }: { bill: Bill; people: Person[] }) {
  const paidBy = bill.payers
    .map((payer) => personName(people, payer.personId))
    .join(", ");

  return (
    <div className="rounded-[16px] border border-line bg-surface p-3 shadow-sm shadow-black/[0.03]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-black">{bill.title}</p>
          <p className="mt-1 flex items-center gap-1 text-xs font-bold text-muted">
            <CalendarDays size={14} />
            {bill.date}
          </p>
        </div>
        <p className="shrink-0 text-lg font-black tabular-nums">
          {formatMoney(bill.totalAmount)}
        </p>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-bold text-muted">
        <span className="rounded-full bg-surface-muted px-2.5 py-1">
          Paid {formatMoney(getPaidTotal(bill))}
        </span>
        <span className="rounded-full bg-surface-muted px-2.5 py-1">
          Split {formatMoney(getSplitTotal(bill))}
        </span>
      </div>
      <p className="mt-2 truncate text-xs font-semibold text-muted">
        {paidBy ? `Paid by ${paidBy}` : "Payer not added"}
      </p>
    </div>
  );
}
