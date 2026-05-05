"use client";

import { Clipboard } from "lucide-react";
import { formatMoney, getNetBalances, getSettlements } from "@/lib/cricsplit/calculations";
import {
  buildSettlementMessage,
  buildSummaryMessage,
} from "@/lib/cricsplit/messages";
import { copyText, ShareActions } from "../components/share-actions";
import { useCricSplit } from "../state/cricsplit-provider";

function personName(data: ReturnType<typeof useCricSplit>["data"], personId: string) {
  return data.people.find((person) => person.id === personId)?.name ?? "Unknown";
}

export function SummaryView() {
  const {
    data,
    includeAccounts,
    setIncludeAccounts,
    setNotice,
  } = useCricSplit();
  const balances = getNetBalances(data);
  const settlements = getSettlements(data);
  const summaryText = buildSummaryMessage(data, includeAccounts);
  const totalToReceive = [...balances.values()]
    .filter((amount) => amount > 0)
    .reduce((total, amount) => total + amount, 0);
  const totalToPay = [...balances.values()]
    .filter((amount) => amount < 0)
    .reduce((total, amount) => total + Math.abs(amount), 0);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-black">Summary</h2>
        <p className="mt-1 text-sm font-semibold leading-6 text-muted">
          Net balances across all dates and all bills.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[18px] bg-primary-strong p-4 text-white">
          <p className="text-xs font-black uppercase tracking-[0.12em] text-white/55">
            To receive
          </p>
          <p className="mt-2 text-xl font-black tabular-nums">
            {formatMoney(totalToReceive)}
          </p>
        </div>
        <div className="rounded-[18px] border border-line bg-surface p-4">
          <p className="text-xs font-black uppercase tracking-[0.12em] text-muted">
            To pay
          </p>
          <p className="mt-2 text-xl font-black tabular-nums text-danger">
            {formatMoney(totalToPay)}
          </p>
        </div>
      </div>

      <div className="grid gap-3">
        {data.people.map((person) => {
          const balance = balances.get(person.id) ?? 0;
          return (
            <div
              key={person.id}
              className="flex items-center justify-between rounded-[18px] border border-line bg-surface p-4 shadow-sm shadow-black/[0.03]"
            >
              <div>
                <p className="font-black">{person.name}</p>
                <p className="text-sm font-semibold text-muted">
                  {balance > 0
                    ? "Should receive"
                    : balance < 0
                      ? "Needs to pay"
                      : "Settled"}
                </p>
              </div>
              <p
                className={`font-black tabular-nums ${
                  balance > 0
                    ? "text-success"
                    : balance < 0
                      ? "text-danger"
                      : "text-muted"
                }`}
              >
                {formatMoney(Math.abs(balance))}
              </p>
            </div>
          );
        })}
      </div>

      <div className="rounded-[18px] border border-line bg-surface p-4 shadow-sm shadow-black/[0.03]">
        <h3 className="font-black">Settlement plan</h3>
        <div className="mt-3 space-y-2">
          {settlements.length === 0 ? (
            <p className="text-sm font-semibold text-muted">All settled.</p>
          ) : (
            settlements.map((settlement) => {
              const message = buildSettlementMessage({
                data,
                fromPersonId: settlement.fromPersonId,
                toPersonId: settlement.toPersonId,
                amount: settlement.amount,
                includeAccounts,
              });

              return (
                <div
                  key={`${settlement.fromPersonId}-${settlement.toPersonId}-${settlement.amount}`}
                  className="flex items-center justify-between gap-2 rounded-[14px] bg-surface-muted p-3 text-sm font-bold"
                >
                  <span className="min-w-0">
                    {personName(data, settlement.fromPersonId)} pays{" "}
                    {personName(data, settlement.toPersonId)}{" "}
                    {formatMoney(settlement.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await copyText(message);
                      setNotice("Copied");
                    }}
                    className="flex h-9 shrink-0 items-center gap-1 rounded-[10px] bg-surface px-2 text-xs font-black text-primary"
                  >
                    <Clipboard size={14} />
                    Copy
                  </button>
                </div>
              );
            })
          )}
        </div>
        <div className="mt-3">
          <label className="mb-2 flex items-center gap-3 rounded-[14px] bg-surface-muted p-3 text-sm font-bold">
            <input
              type="checkbox"
              checked={includeAccounts}
              onChange={(event) => setIncludeAccounts(event.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            Include account details
          </label>
          <ShareActions
            text={summaryText}
            onCopied={() => setNotice("Copied")}
          />
        </div>
      </div>
    </section>
  );
}
