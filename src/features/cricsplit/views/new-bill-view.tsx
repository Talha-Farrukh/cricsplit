"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ReceiptText, Users } from "lucide-react";
import { useState } from "react";
import { createId } from "@/lib/cricsplit/ids";
import type { Bill } from "@/lib/cricsplit/types";
import { EmptyState, Input, MoneyInput, Panel, PrimaryButton, SectionTitle } from "../components/ui";
import { useCricSplit } from "../state/cricsplit-provider";

const today = new Date().toISOString().slice(0, 10);

function createBillDraft(): Bill {
  const now = new Date().toISOString();

  return {
    id: createId("bill"),
    title: "",
    totalAmount: 0,
    date: today,
    note: "",
    payers: [],
    splits: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function NewBillView() {
  const router = useRouter();
  const { people, upsertBill, setNotice } = useCricSplit();
  const [bill, setBill] = useState<Bill>(() => createBillDraft());
  const canCreate = bill.title.trim().length > 0 && bill.totalAmount > 0;

  function createBill() {
    if (!canCreate) {
      setNotice("Add title and amount");
      return;
    }

    const nextBill = {
      ...bill,
      title: bill.title.trim(),
      note: bill.note?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    upsertBill(nextBill);
    router.push(`/bills/${nextBill.id}`);
  }

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => router.push("/bills")}
          className="grid h-10 w-10 place-items-center rounded-full bg-surface text-foreground ring-1 ring-line"
          aria-label="Back"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-muted">
            Quick create
          </p>
          <h2 className="text-lg font-black">New bill</h2>
        </div>
        <Link
          href="/bills"
          className="h-10 rounded-full px-3 py-2 text-sm font-black text-muted"
        >
          Close
        </Link>
      </div>

      {people.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Add people first"
          body="Create your people list once, then every bill can be split later."
          action="Add people"
          onAction={() => router.push("/people")}
        />
      ) : (
        <>
          <div className="rounded-[24px] bg-primary-strong p-5 text-white">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-accent">
              <ReceiptText size={24} />
            </div>
            <h2 className="mt-4 text-2xl font-black">Create the bill now.</h2>
            <p className="mt-2 text-sm font-semibold leading-6 text-white/65">
              Add paid and split details now or later from the bill page.
            </p>
          </div>

          <Panel>
            <SectionTitle
              title="Bill basics"
              body="Only title, amount, and date are needed to create a record."
            />
            <Input
              label="Title"
              value={bill.title}
              onChange={(value) => setBill({ ...bill, title: value })}
              required
            />
            <MoneyInput
              label="Total amount"
              value={bill.totalAmount}
              onChange={(amount) => setBill({ ...bill, totalAmount: amount })}
            />
            <Input
              label="Date"
              type="date"
              value={bill.date}
              onChange={(value) => setBill({ ...bill, date: value })}
            />
            <Input
              label="Note"
              value={bill.note ?? ""}
              onChange={(value) => setBill({ ...bill, note: value })}
            />
            <PrimaryButton disabled={!canCreate} onClick={createBill}>
              Create bill
            </PrimaryButton>
          </Panel>
        </>
      )}
    </section>
  );
}
