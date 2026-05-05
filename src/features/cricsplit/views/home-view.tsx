"use client";

import Link from "next/link";
import { ArrowRight, Banknote, CalendarDays, Plus, ReceiptText, Users } from "lucide-react";
import { formatMoney, getNetBalances, sum } from "@/lib/cricsplit/calculations";
import type { Bill, Person } from "@/lib/cricsplit/types";
import { BillRow } from "../components/bill-row";
import { EmptyState } from "../components/ui";
import { useCricSplit } from "../state/cricsplit-provider";

function personName(people: Person[], personId: string) {
  return people.find((person) => person.id === personId)?.name ?? "Unknown";
}

function dateLabel(date: string) {
  return new Intl.DateTimeFormat("en-PK", {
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

export function HomeView() {
  const { data, people } = useCricSplit();
  const balances = getNetBalances(data);
  const topBalance = [...balances.entries()].sort(
    (a, b) => Math.abs(b[1]) - Math.abs(a[1]),
  )[0];
  const totalSpent = sum(data.bills.map((bill) => bill.totalAmount));
  const billDays = groupBillsByDate(data.bills).slice(0, 4);
  const openAmount = topBalance ? Math.abs(topBalance[1]) : 0;

  return (
    <section className="space-y-5">
      <div className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-sm shadow-black/[0.04]">
        <div className="bg-primary-strong px-5 py-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-white/65">Group ledger</p>
              <p className="mt-1 text-[34px] font-black leading-9 tracking-normal">
                {formatMoney(totalSpent)}
              </p>
            </div>
            <div className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-accent">
              <Banknote size={24} />
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 divide-x divide-white/10 rounded-[16px] bg-white/8 text-center">
            <Metric label="Days" value={groupBillsByDate(data.bills).length} />
            <Metric label="Bills" value={data.bills.length} />
            <Metric label="People" value={people.length} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 p-3">
          <Link
            href="/bills/new"
            className="flex min-h-12 items-center justify-center gap-2 rounded-[16px] bg-primary text-sm font-black text-white"
          >
            <Plus size={18} />
            Add bill
          </Link>
          <Link
            href="/summary"
            className="flex min-h-12 items-center justify-center gap-2 rounded-[16px] bg-surface-muted text-sm font-black text-primary-strong"
          >
            Settle up
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>

      {people.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Add your cricket circle"
          body="Start with names only. Phone, email, and payment account can be added when needed."
          action="Add people"
          onAction={() => {
            window.location.href = "/people";
          }}
        />
      ) : data.bills.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Record the first day"
          body="Create bills for cricket, food, ground booking, or any other outing on the right date."
          action="Add bill"
          onAction={() => {
            window.location.href = "/bills/new";
          }}
        />
      ) : (
        <>
          {topBalance && (
            <Link
              href="/summary"
              className="flex items-center justify-between gap-3 rounded-[18px] border border-line bg-surface p-4 shadow-sm shadow-black/[0.03]"
            >
              <div>
                <p className="text-xs font-black uppercase tracking-[0.12em] text-muted">
                  Open balance
                </p>
                <p className="mt-1 text-base font-black">
                  {personName(people, topBalance[0])}{" "}
                  {topBalance[1] >= 0 ? "should receive" : "needs to pay"}
                </p>
              </div>
              <p className="text-lg font-black tabular-nums text-primary">
                {formatMoney(openAmount)}
              </p>
            </Link>
          )}

          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black">Recent days</h2>
              <p className="text-sm font-semibold text-muted">Bills grouped by date</p>
            </div>
            <Link href="/bills" className="text-sm font-black text-primary">
              View all
            </Link>
          </div>

          <div className="space-y-3">
            {billDays.map((day) => (
              <section
                key={day.date}
                className="rounded-[18px] border border-line bg-surface p-3 shadow-sm shadow-black/[0.03]"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-surface-muted text-primary">
                      <CalendarDays size={17} />
                    </span>
                    <div>
                      <h3 className="text-sm font-black">{dateLabel(day.date)}</h3>
                      <p className="text-xs font-semibold text-muted">
                        {day.bills.length} bill{day.bills.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-black tabular-nums">
                    {formatMoney(sum(day.bills.map((bill) => bill.totalAmount)))}
                  </span>
                </div>
                <div className="space-y-2">
                  {day.bills.slice(0, 2).map((bill) => (
                    <Link key={bill.id} href={`/bills/${bill.id}`} className="block">
                      <BillRow bill={bill} people={people} />
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="px-2 py-3">
      <p className="text-xl font-black">{value}</p>
      <p className="mt-0.5 text-[11px] font-bold text-white/60">{label}</p>
    </div>
  );
}
