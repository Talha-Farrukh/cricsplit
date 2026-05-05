import {
  formatMoney,
  getPersonPaidTotal,
  getPersonSplitTotal,
  getSettlements,
  sum,
} from "./calculations";
import type { Bill, CricSplitData, Person } from "./types";

function findPerson(people: Person[], id: string) {
  return people.find((person) => person.id === id);
}

function accountText(person?: Person) {
  if (!person) {
    return "";
  }

  const lines = [person.accountName, person.accountNumber]
    .map((value) => value?.trim())
    .filter(Boolean);

  return lines.length ? lines.join("\n") : "";
}

export function buildBillMessage({
  data,
  bill,
  personId,
  includeAccounts,
}: {
  data: CricSplitData;
  bill: Bill;
  personId?: string;
  includeAccounts: boolean;
}) {
  const people = data.people;
  const visibleSplits = personId
    ? bill.splits.filter((split) => split.personId === personId)
    : bill.splits;
  const lines = [
    `CricSplit - ${bill.title}`,
    `Date: ${bill.date}`,
    `Bill total: ${formatMoney(bill.totalAmount)}`,
    "",
    "Paid by:",
    ...bill.payers.map((payer) => {
      const person = findPerson(people, payer.personId);
      return `${person?.name ?? "Unknown"}: ${formatMoney(payer.amount)}`;
    }),
    "",
    personId ? "Your contribution:" : "Contributions:",
  ];

  for (const split of visibleSplits) {
    const person = findPerson(people, split.personId);
    const parts = split.lines
      .filter((line) => line.amount > 0)
      .map((line) => `${line.label || bill.title} ${formatMoney(line.amount)}`);
    const total = sum(split.lines.map((line) => line.amount));
    const detail = parts.length > 1 ? `${parts.join(" + ")} = ` : "";

    lines.push(`${person?.name ?? "Unknown"}: ${detail}${formatMoney(total)}`);
  }

  if (includeAccounts) {
    const payerAccounts = bill.payers
      .map((payer) => findPerson(people, payer.personId))
      .filter((person): person is Person => Boolean(person))
      .map((person) => {
        const details = accountText(person);
        return details ? `${person.name}\n${details}` : "";
      })
      .filter(Boolean);

    if (payerAccounts.length > 0) {
      lines.push("", "Payment account:", ...payerAccounts);
    }
  }

  return lines.join("\n").trim();
}

export function buildSettlementMessage({
  data,
  fromPersonId,
  toPersonId,
  amount,
  includeAccounts,
}: {
  data: CricSplitData;
  fromPersonId: string;
  toPersonId: string;
  amount: number;
  includeAccounts: boolean;
}) {
  const from = findPerson(data.people, fromPersonId);
  const to = findPerson(data.people, toPersonId);
  const lines = [
    `${from?.name ?? "Friend"}, please pay ${to?.name ?? "Unknown"} ${formatMoney(amount)}.`,
  ];

  if (includeAccounts) {
    const details = accountText(to);
    if (details) {
      lines.push("", "Payment account:", `${to?.name ?? "Unknown"}\n${details}`);
    }
  }

  return lines.join("\n").trim();
}

export function buildSummaryMessage(data: CricSplitData, includeAccounts: boolean) {
  const settlements = getSettlements(data);
  const lines = ["CricSplit summary", ""];

  if (settlements.length === 0) {
    lines.push("All settled.");
  } else {
    lines.push(
      ...settlements.map((settlement) => {
        const from = findPerson(data.people, settlement.fromPersonId);
        const to = findPerson(data.people, settlement.toPersonId);
        return `${from?.name ?? "Unknown"} pays ${to?.name ?? "Unknown"}: ${formatMoney(settlement.amount)}`;
      }),
    );
  }

  if (includeAccounts) {
    const receivingPersonIds = new Set(settlements.map((item) => item.toPersonId));
    const accountLines = [...receivingPersonIds]
      .map((id) => findPerson(data.people, id))
      .filter((person): person is Person => Boolean(person))
      .map((person) => {
        const details = accountText(person);
        return details ? `${person.name}\n${details}` : "";
      })
      .filter(Boolean);

    if (accountLines.length > 0) {
      lines.push("", "Payment accounts:", ...accountLines);
    }
  }

  return lines.join("\n").trim();
}

export function buildPersonSummaryMessage(
  data: CricSplitData,
  personId: string,
  includeAccounts: boolean,
) {
  const person = findPerson(data.people, personId);
  const lines = [`${person?.name ?? "Friend"}, your CricSplit amount:`, ""];

  for (const bill of data.bills) {
    const share = getPersonSplitTotal(bill, personId);
    const paid = getPersonPaidTotal(bill, personId);

    if (share > 0 || paid > 0) {
      const split = bill.splits.find((item) => item.personId === personId);
      const itemLines = split?.lines.filter((line) => line.amount > 0) ?? [];
      const detail =
        itemLines.length > 1
          ? `${itemLines.map((line) => `${line.label || bill.title} ${formatMoney(line.amount)}`).join(" + ")} = `
          : "";
      lines.push(`${bill.title}: ${detail}${formatMoney(share)}`);
    }
  }

  const total = sum(data.bills.map((bill) => getPersonSplitTotal(bill, personId)));
  lines.push("", `Total: ${formatMoney(total)}`);

  if (includeAccounts) {
    const settlements = getSettlements(data).filter(
      (settlement) => settlement.fromPersonId === personId,
    );
    const accountLines = settlements
      .map((settlement) => findPerson(data.people, settlement.toPersonId))
      .filter((item): item is Person => Boolean(item))
      .map((receiver) => {
        const details = accountText(receiver);
        return details ? `${receiver.name}\n${details}` : "";
      })
      .filter(Boolean);

    if (accountLines.length > 0) {
      lines.push("", "Payment account:", ...accountLines);
    }
  }

  return lines.join("\n").trim();
}
