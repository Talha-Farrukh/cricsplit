import type { Bill, CricSplitData, Settlement } from "./types";

export function formatMoney(amount: number) {
  return `Rs ${Math.round(amount).toLocaleString("en-PK")}`;
}

export function sum(values: number[]) {
  return values.reduce((total, value) => total + safeAmount(value), 0);
}

export function safeAmount(value: number | string | undefined) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
}

export function getPaidTotal(bill: Pick<Bill, "payers">) {
  return sum(bill.payers.map((payer) => payer.amount));
}

export function getSplitTotal(bill: Pick<Bill, "splits">) {
  return sum(
    bill.splits.flatMap((split) => split.lines.map((line) => line.amount)),
  );
}

export function getPersonSplitTotal(bill: Bill, personId: string) {
  return sum(
    bill.splits
      .filter((split) => split.personId === personId)
      .flatMap((split) => split.lines.map((line) => line.amount)),
  );
}

export function getPersonPaidTotal(bill: Bill, personId: string) {
  return sum(
    bill.payers
      .filter((payer) => payer.personId === personId)
      .map((payer) => payer.amount),
  );
}

export function getBillStatus(bill: Bill) {
  const paidTotal = getPaidTotal(bill);
  const splitTotal = getSplitTotal(bill);

  return {
    paidTotal,
    splitTotal,
    paidRemaining: bill.totalAmount - paidTotal,
    splitRemaining: bill.totalAmount - splitTotal,
    isPaidComplete: paidTotal === bill.totalAmount,
    isSplitComplete: splitTotal === bill.totalAmount,
    isOverPaid: paidTotal > bill.totalAmount,
    isOverSplit: splitTotal > bill.totalAmount,
    canSave:
      bill.totalAmount > 0 &&
      paidTotal === bill.totalAmount &&
      splitTotal === bill.totalAmount &&
      bill.payers.length > 0 &&
      bill.splits.length > 0,
  };
}

export function createEqualSplit(totalAmount: number, personIds: string[]) {
  if (personIds.length === 0) {
    return [];
  }

  const baseAmount = Math.floor(totalAmount / personIds.length);
  const remainder = totalAmount - baseAmount * personIds.length;

  return personIds.map((personId, index) => ({
    personId,
    amount: baseAmount + (index === 0 ? remainder : 0),
  }));
}

export function getNetBalances(data: CricSplitData) {
  const balances = new Map<string, number>();

  for (const person of data.people) {
    balances.set(person.id, 0);
  }

  for (const bill of data.bills) {
    for (const payer of bill.payers) {
      balances.set(
        payer.personId,
        (balances.get(payer.personId) ?? 0) + payer.amount,
      );
    }

    for (const split of bill.splits) {
      balances.set(
        split.personId,
        (balances.get(split.personId) ?? 0) -
          sum(split.lines.map((line) => line.amount)),
      );
    }
  }

  return balances;
}

export function getSettlements(data: CricSplitData): Settlement[] {
  const balances = getNetBalances(data);
  const debtors = [...balances.entries()]
    .filter(([, amount]) => amount < 0)
    .map(([personId, amount]) => ({ personId, amount: Math.abs(amount) }))
    .sort((a, b) => b.amount - a.amount);
  const receivers = [...balances.entries()]
    .filter(([, amount]) => amount > 0)
    .map(([personId, amount]) => ({ personId, amount }))
    .sort((a, b) => b.amount - a.amount);
  const settlements: Settlement[] = [];

  let debtorIndex = 0;
  let receiverIndex = 0;

  while (debtorIndex < debtors.length && receiverIndex < receivers.length) {
    const debtor = debtors[debtorIndex];
    const receiver = receivers[receiverIndex];
    const amount = Math.min(debtor.amount, receiver.amount);

    if (amount > 0) {
      settlements.push({
        fromPersonId: debtor.personId,
        toPersonId: receiver.personId,
        amount,
      });
    }

    debtor.amount -= amount;
    receiver.amount -= amount;

    if (debtor.amount === 0) {
      debtorIndex += 1;
    }

    if (receiver.amount === 0) {
      receiverIndex += 1;
    }
  }

  return settlements;
}

