"use client";

import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";
import { ArrowLeft, GripVertical, ListPlus, Pencil, ReceiptText, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import {
  createEqualSplit,
  formatMoney,
  getPaidTotal,
  getSplitTotal,
  safeAmount,
  sum,
} from "@/lib/cricsplit/calculations";
import { createId } from "@/lib/cricsplit/ids";
import { buildBillMessage } from "@/lib/cricsplit/messages";
import type { Bill, BillSplit, Person, SplitLine } from "@/lib/cricsplit/types";
import { ShareActions } from "../components/share-actions";
import {
  BottomSheet,
  EmptyState,
  Input,
  MoneyInput,
  Panel,
  PrimaryButton,
  SectionTitle,
} from "../components/ui";
import { useCricSplit } from "../state/cricsplit-provider";

function personName(people: Person[], personId: string) {
  return people.find((person) => person.id === personId)?.name ?? "Unknown";
}

function getPersonPaidAmount(bill: Bill, personId: string) {
  return sum(
    bill.payers
      .filter((payer) => payer.personId === personId)
      .map((payer) => payer.amount),
  );
}

function getPersonSplit(bill: Bill, personId: string) {
  return bill.splits.find((split) => split.personId === personId);
}

function getPersonSplitAmount(bill: Bill, personId: string) {
  const split = getPersonSplit(bill, personId);
  return split ? sum(split.lines.map((line) => line.amount)) : 0;
}

export function BillDetailView({ billId }: { billId: string }) {
  const router = useRouter();
  const {
    data,
    people,
    includeAccounts,
    setIncludeAccounts,
    setNotice,
    reorderPeople,
    upsertBill,
    deleteBill,
  } = useCricSplit();
  const bill = data.bills.find((item) => item.id === billId) ?? null;
  const [linePersonId, setLinePersonId] = useState<string | null>(null);
  const [isBasicsOpen, setIsBasicsOpen] = useState(false);
  const [isPayerOpen, setIsPayerOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const payerSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const paidTotal = bill ? getPaidTotal(bill) : 0;
  const splitTotal = bill ? getSplitTotal(bill) : 0;
  const paidRemaining = bill ? bill.totalAmount - paidTotal : 0;
  const splitRemaining = bill ? bill.totalAmount - splitTotal : 0;
  const shareText = useMemo(
    () =>
      bill
        ? buildBillMessage({
            data,
            bill,
            includeAccounts,
          })
        : "",
    [bill, data, includeAccounts],
  );

  if (!bill) {
    return (
      <EmptyState
        icon={ReceiptText}
        title="Bill not found"
        body="This bill may have been deleted."
        action="Back to bills"
        onAction={() => router.push("/bills")}
      />
    );
  }

  const activeBill = bill;

  function updateBill(nextBill: Bill) {
    upsertBill({ ...nextBill, updatedAt: new Date().toISOString() }, { silent: true });
  }

  function updatePayerAmount(personId: string, amount: number) {
    const existing = activeBill.payers.find((payer) => payer.personId === personId);
    const payers =
      amount <= 0
        ? activeBill.payers.filter((payer) => payer.personId !== personId)
        : existing
          ? activeBill.payers.map((payer) =>
              payer.personId === personId ? { ...payer, amount } : payer,
            )
          : [...activeBill.payers, { id: createId("payer"), personId, amount }];

    updateBill({ ...activeBill, payers });
  }

  function handlePayerDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = people.findIndex((person) => person.id === active.id);
    const newIndex = people.findIndex((person) => person.id === over.id);

    if (oldIndex >= 0 && newIndex >= 0) {
      reorderPeople(arrayMove(people, oldIndex, newIndex));
    }
  }

  function updateSplitAmount(personId: string, amount: number) {
    const existing = getPersonSplit(activeBill, personId);
    const splits =
      amount <= 0
        ? activeBill.splits.filter((split) => split.personId !== personId)
        : existing
          ? activeBill.splits.map((split) =>
              split.personId === personId
                ? {
                    ...split,
                    lines: [
                      {
                        id: split.lines[0]?.id ?? createId("line"),
                        label: split.lines[0]?.label || "Share",
                        amount,
                      },
                      ...split.lines.slice(1).map((line) => ({ ...line, amount: 0 })),
                    ],
                  }
                : split,
            )
          : [
              ...activeBill.splits,
              {
                id: createId("split"),
                personId,
                lines: [{ id: createId("line"), label: "Share", amount }],
              },
            ];

    updateBill({ ...activeBill, splits });
  }

  function applyEqualSplit() {
    updateBill({
      ...activeBill,
      splits: createEqualSplit(
        activeBill.totalAmount,
        people.map((person) => person.id),
      ).map((item) => {
        const existing = getPersonSplit(activeBill, item.personId);
        return {
          id: existing?.id ?? createId("split"),
          personId: item.personId,
          lines: [
            {
              id: existing?.lines[0]?.id ?? createId("line"),
              label: existing?.lines[0]?.label || "Share",
              amount: item.amount,
            },
          ],
        };
      }),
    });
  }

  function updateSplitLines(personId: string, lines: SplitLine[]) {
    const existing = getPersonSplit(activeBill, personId);
    const validLines = lines.filter((line) => line.amount > 0 || line.label.trim());
    const split: BillSplit = {
      id: existing?.id ?? createId("split"),
      personId,
      lines:
        validLines.length > 0
          ? validLines.map((line) => ({
              ...line,
              label: line.label.trim() || "Share",
            }))
          : [{ id: createId("line"), label: "Share", amount: 0 }],
    };

    updateBill({
      ...activeBill,
      splits:
        sum(split.lines.map((line) => line.amount)) <= 0
          ? activeBill.splits.filter((item) => item.personId !== personId)
          : existing
            ? activeBill.splits.map((item) => (item.personId === personId ? split : item))
            : [...activeBill.splits, split],
    });
  }

  const lineSplit = linePersonId ? getPersonSplit(activeBill, linePersonId) : null;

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
        <div className="min-w-0 text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-muted">
            Bill details
          </p>
          <h2 className="truncate text-lg font-black">{activeBill.title}</h2>
        </div>
        <button
          type="button"
          onClick={() => setIsDeleteOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-full bg-[#fff0ea] text-danger"
          aria-label="Delete bill"
        >
          <Trash2 size={18} />
        </button>
      </div>

      <div className="rounded-[24px] bg-primary-strong p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white/60">{activeBill.date}</p>
            <p className="mt-1 text-4xl font-black tabular-nums">
              {formatMoney(activeBill.totalAmount)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsBasicsOpen(true)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-white"
            aria-label="Edit bill"
          >
            <Pencil size={18} />
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <StatusPill label="Paid" amount={paidRemaining} />
          <StatusPill label="Split" amount={splitRemaining} />
        </div>
      </div>

      <Panel>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-black uppercase tracking-[0.12em] text-muted">
              Paid by
            </p>
            <p className="mt-1 truncate text-lg font-black">
              {activeBill.payers.length > 0
                ? activeBill.payers
                    .map(
                      (payer) =>
                        `${personName(people, payer.personId)} ${formatMoney(payer.amount)}`,
                    )
                    .join(", ")
                : "Not added yet"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsPayerOpen(true)}
            className="min-h-11 shrink-0 rounded-[14px] bg-primary px-4 text-sm font-black text-white"
          >
            {activeBill.payers.length > 0 ? "Change" : "Add payer"}
          </button>
        </div>
        <BalanceLine total={paidTotal} remaining={paidRemaining} />
      </Panel>

      <Panel>
        <div className="flex items-start justify-between gap-3">
          <SectionTitle
            title="Split"
            body="Custom by default. Type each person's amount, or use equal fill."
          />
          <button
            type="button"
            onClick={applyEqualSplit}
            className="min-h-10 shrink-0 rounded-[12px] bg-surface-muted px-3 text-xs font-black text-primary"
          >
            Fill equally
          </button>
        </div>
        <div className="space-y-2">
          {people.map((person) => {
            const split = getPersonSplit(activeBill, person.id);
            return (
              <AmountRow
                key={person.id}
                person={person}
                amount={getPersonSplitAmount(activeBill, person.id)}
                onChange={(amount) => updateSplitAmount(person.id, amount)}
                actionLabel={split && split.lines.length > 1 ? `${split.lines.length} lines` : "Lines"}
                onAction={() => setLinePersonId(person.id)}
              />
            );
          })}
        </div>
        <BalanceLine total={splitTotal} remaining={splitRemaining} />
      </Panel>

      <Panel>
        <label className="flex items-center gap-3 rounded-[14px] bg-surface-muted p-3 text-sm font-bold">
          <input
            type="checkbox"
            checked={includeAccounts}
            onChange={(event) => setIncludeAccounts(event.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Include account details in message
        </label>
        <ShareActions
          text={shareText}
          onCopied={() => setNotice("Copied")}
        />
      </Panel>

      <BottomSheet
        open={isBasicsOpen}
        title="Edit bill"
        onClose={() => setIsBasicsOpen(false)}
      >
        <div className="space-y-3">
          <Input
            label="Title"
            value={activeBill.title}
            onChange={(value) => updateBill({ ...activeBill, title: value })}
          />
          <MoneyInput
            label="Total amount"
            value={activeBill.totalAmount}
            onChange={(amount) => updateBill({ ...activeBill, totalAmount: amount })}
          />
          <Input
            label="Date"
            type="date"
            value={activeBill.date}
            onChange={(value) => updateBill({ ...activeBill, date: value })}
          />
          <PrimaryButton onClick={() => setIsBasicsOpen(false)}>Done</PrimaryButton>
        </div>
      </BottomSheet>

      <BottomSheet
        open={isPayerOpen}
        title="Who paid?"
        onClose={() => setIsPayerOpen(false)}
      >
        <div className="space-y-3">
          <p className="text-sm font-semibold leading-6 text-muted">
            Usually one person pays. Add more payer amounts only when needed.
          </p>
          <DndContext
            sensors={payerSensors}
            collisionDetection={closestCenter}
            onDragEnd={handlePayerDragEnd}
          >
            <SortableContext
              items={people.map((person) => person.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2">
                {people.map((person) => (
                  <SortableAmountRow
                    key={person.id}
                    person={person}
                    amount={getPersonPaidAmount(activeBill, person.id)}
                    onChange={(amount) => updatePayerAmount(person.id, amount)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <BalanceLine total={paidTotal} remaining={paidRemaining} />
          <PrimaryButton onClick={() => setIsPayerOpen(false)}>Done</PrimaryButton>
        </div>
      </BottomSheet>

      <BottomSheet
        open={linePersonId !== null}
        title={linePersonId ? `${personName(people, linePersonId)} split lines` : "Split lines"}
        onClose={() => setLinePersonId(null)}
      >
        {linePersonId && (
          <SplitLinesEditor
            lines={
              lineSplit?.lines.length
                ? lineSplit.lines
                : [{ id: createId("line"), label: "Share", amount: 0 }]
            }
            onSave={(lines) => {
              updateSplitLines(linePersonId, lines);
              setLinePersonId(null);
            }}
          />
        )}
      </BottomSheet>

      <BottomSheet
        open={isDeleteOpen}
        title="Delete bill?"
        onClose={() => setIsDeleteOpen(false)}
      >
        <div className="space-y-3">
          <p className="text-sm font-semibold leading-6 text-muted">
            This will remove the bill, payer amounts, and split details.
          </p>
          <button
            type="button"
            onClick={() => {
              deleteBill(activeBill.id);
              setIsDeleteOpen(false);
              router.push("/bills");
            }}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-danger text-sm font-black text-white"
          >
            <Trash2 size={17} />
            Delete bill
          </button>
          <button
            type="button"
            onClick={() => setIsDeleteOpen(false)}
            className="h-11 w-full rounded-[14px] bg-surface-muted text-sm font-black text-primary"
          >
            Keep bill
          </button>
        </div>
      </BottomSheet>
    </section>
  );
}

function StatusPill({ label, amount }: { label: string; amount: number }) {
  const complete = amount === 0;
  const over = amount < 0;

  return (
    <div className="rounded-[16px] bg-white/10 p-3">
      <p className="text-xs font-black uppercase tracking-[0.12em] text-white/50">
        {label}
      </p>
      <p className={`mt-1 text-sm font-black tabular-nums ${complete ? "text-accent" : over ? "text-[#ffb49d]" : "text-white"}`}>
        {complete
          ? "Complete"
          : over
            ? `Over ${formatMoney(Math.abs(amount))}`
            : `${formatMoney(amount)} left`}
      </p>
    </div>
  );
}

function AmountRow({
  person,
  amount,
  dragHandle,
  actionLabel,
  onChange,
  onAction,
}: {
  person: Person;
  amount: number;
  dragHandle?: ReactNode;
  actionLabel?: string;
  onChange: (amount: number) => void;
  onAction?: () => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_118px] gap-2 rounded-[14px] bg-surface-muted p-2">
      <div className="flex min-w-0 items-center gap-2">
        {dragHandle}
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-strong text-sm font-black text-white">
          {person.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-black">{person.name}</p>
          {onAction && (
            <button
              type="button"
              onClick={onAction}
              className="flex items-center gap-1 text-xs font-black text-primary"
            >
              <ListPlus size={13} />
              {actionLabel}
            </button>
          )}
        </div>
      </div>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        value={amount || ""}
        onChange={(event) => onChange(safeAmount(event.target.value))}
        className="min-h-11 min-w-0 rounded-[12px] border border-line bg-surface px-3 text-right text-base font-black tabular-nums outline-none focus:border-primary"
        aria-label={`${person.name} amount`}
      />
    </div>
  );
}

function SortableAmountRow({
  person,
  amount,
  onChange,
}: {
  person: Person;
  amount: number;
  onChange: (amount: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: person.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isDragging ? "relative z-10 opacity-80" : undefined}
    >
      <AmountRow
        person={person}
        amount={amount}
        onChange={onChange}
        dragHandle={
          <button
            type="button"
            className="grid h-9 w-8 shrink-0 touch-none place-items-center rounded-[10px] bg-surface text-muted"
            aria-label={`Reorder ${person.name}`}
            {...attributes}
            {...listeners}
          >
            <GripVertical size={16} />
          </button>
        }
      />
    </div>
  );
}

function BalanceLine({ total, remaining }: { total: number; remaining: number }) {
  const over = remaining < 0;
  const complete = remaining === 0;

  return (
    <div
      className={`rounded-[14px] p-3 text-sm font-black ${
        over
          ? "bg-[#fff0ea] text-danger"
          : complete
            ? "bg-[#e8f3df] text-success"
            : "bg-surface-muted text-muted"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span>Total {formatMoney(total)}</span>
        <span>
          {over
            ? `Over ${formatMoney(Math.abs(remaining))}`
            : complete
              ? "Completed"
              : `${formatMoney(remaining)} left`}
        </span>
      </div>
    </div>
  );
}

function SplitLinesEditor({
  lines,
  onSave,
}: {
  lines: SplitLine[];
  onSave: (lines: SplitLine[]) => void;
}) {
  const [draftLines, setDraftLines] = useState<SplitLine[]>(lines);

  function updateLine(lineId: string, field: "label" | "amount", value: string) {
    setDraftLines((current) =>
      current.map((line) =>
        line.id === lineId
          ? {
              ...line,
              [field]: field === "amount" ? safeAmount(value) : value,
            }
          : line,
      ),
    );
  }

  return (
    <div className="space-y-3">
      {draftLines.map((line) => (
        <div key={line.id} className="grid grid-cols-[1fr_112px_40px] gap-2">
          <input
            value={line.label}
            onChange={(event) => updateLine(line.id, "label", event.target.value)}
            placeholder="Item"
            className="min-h-11 min-w-0 rounded-[12px] border border-line bg-surface px-3 text-sm font-semibold outline-none focus:border-primary"
          />
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={line.amount || ""}
            onChange={(event) => updateLine(line.id, "amount", event.target.value)}
            className="min-h-11 min-w-0 rounded-[12px] border border-line bg-surface px-3 text-right text-sm font-black outline-none focus:border-primary"
          />
          <button
            type="button"
            disabled={draftLines.length === 1}
            onClick={() =>
              setDraftLines((current) => current.filter((item) => item.id !== line.id))
            }
            className="grid h-11 w-10 place-items-center rounded-[12px] bg-[#fff0ea] text-danger disabled:opacity-30"
            aria-label="Remove line"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          setDraftLines((current) => [
            ...current,
            { id: createId("line"), label: "Item", amount: 0 },
          ])
        }
        className="h-11 w-full rounded-[14px] bg-surface-muted text-sm font-black text-primary"
      >
        Add line
      </button>
      <PrimaryButton onClick={() => onSave(draftLines)}>Save split lines</PrimaryButton>
    </div>
  );
}
