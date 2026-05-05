import { asc, eq } from "drizzle-orm";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { sum } from "../cricsplit/calculations";
import type { BillSplit, CricSplitData } from "../cricsplit/types";
import { getDb } from "./client";
import {
  billPayers,
  billSplitLines,
  billSplits,
  bills,
  groups,
  people,
} from "./schema";

const DEFAULT_GROUP_ID = "default";
const DEFAULT_GROUP_NAME = "CricSplit";
const FALLBACK_PATH = path.join(process.cwd(), ".data", "cricsplit.json");

const emptyData: CricSplitData = {
  people: [],
  bills: [],
};

function normalizeData(data: CricSplitData): CricSplitData {
  return {
    people: data.people
      .map((person, index) => ({
        ...person,
        name: person.name.trim(),
        phone: person.phone?.trim() || undefined,
        email: person.email?.trim() || undefined,
        accountName: person.accountName?.trim() || undefined,
        accountNumber: person.accountNumber?.trim() || undefined,
        sortOrder: index,
      }))
      .filter((person) => person.name),
    bills: data.bills
      .filter((bill) => bill.title.trim() && bill.totalAmount > 0)
      .map((bill) => ({
        ...bill,
        title: bill.title.trim(),
        totalAmount: Math.round(bill.totalAmount),
        note: bill.note?.trim() || undefined,
        payers: bill.payers
          .filter((payer) => payer.personId && payer.amount > 0)
          .map((payer) => ({ ...payer, amount: Math.round(payer.amount) })),
        splits: bill.splits
          .filter((split) => split.personId)
          .map((split) => ({
            ...split,
            lines: split.lines
              .filter((line) => line.amount > 0)
              .map((line) => ({
                ...line,
                label: line.label.trim() || bill.title.trim(),
                amount: Math.round(line.amount),
              })),
          })),
      })),
  };
}

async function readFallbackData() {
  try {
    const raw = await readFile(FALLBACK_PATH, "utf8");
    return normalizeData(JSON.parse(raw) as CricSplitData);
  } catch {
    return emptyData;
  }
}

async function writeFallbackData(data: CricSplitData) {
  await mkdir(path.dirname(FALLBACK_PATH), { recursive: true });
  await writeFile(FALLBACK_PATH, JSON.stringify(normalizeData(data), null, 2));
}

export async function getCricSplitData(): Promise<CricSplitData> {
  const db = getDb();

  if (!db) {
    return readFallbackData();
  }

  const [personRows, billRows, payerRows, splitRows, lineRows] =
    await Promise.all([
      db
        .select()
        .from(people)
        .where(eq(people.groupId, DEFAULT_GROUP_ID))
        .orderBy(asc(people.sortOrder)),
      db
        .select()
        .from(bills)
        .where(eq(bills.groupId, DEFAULT_GROUP_ID))
        .orderBy(asc(bills.billDate)),
      db.select().from(billPayers),
      db.select().from(billSplits),
      db.select().from(billSplitLines),
    ]);

  const billIds = new Set(billRows.map((bill) => bill.id));
  const splitsByBill = new Map<string, BillSplit[]>();

  for (const split of splitRows.filter((split) => billIds.has(split.billId))) {
    splitsByBill.set(split.billId, [
      ...(splitsByBill.get(split.billId) ?? []),
      {
        id: split.id,
        personId: split.personId,
        lines: lineRows
          .filter((line) => line.billSplitId === split.id)
          .map((line) => ({
            id: line.id,
            label: line.label,
            amount: line.amount,
          })),
      },
    ]);
  }

  const data: CricSplitData = {
    people: personRows.map((person) => ({
      id: person.id,
      name: person.name,
      phone: person.phone ?? undefined,
      email: person.email ?? undefined,
      accountName: person.accountName ?? undefined,
      accountNumber: person.accountNumber ?? undefined,
      sortOrder: person.sortOrder,
    })),
    bills: billRows.map((bill) => ({
      id: bill.id,
      title: bill.title,
      totalAmount: bill.totalAmount,
      date: bill.billDate,
      note: bill.note ?? undefined,
      createdAt: bill.createdAt.toISOString(),
      updatedAt: bill.updatedAt.toISOString(),
      payers: payerRows
        .filter((payer) => payer.billId === bill.id)
        .map((payer) => ({
          id: payer.id,
          personId: payer.personId,
          amount: payer.amount,
        })),
      splits: splitsByBill.get(bill.id) ?? [],
    })),
  };

  return normalizeData(data);
}

export async function saveCricSplitData(data: CricSplitData) {
  const normalized = normalizeData(data);
  const db = getDb();

  if (!db) {
    await writeFallbackData(normalized);
    return normalized;
  }

  await db.transaction(async (tx) => {
    await tx.delete(billSplitLines);
    await tx.delete(billSplits);
    await tx.delete(billPayers);
    await tx.delete(bills).where(eq(bills.groupId, DEFAULT_GROUP_ID));
    await tx.delete(people).where(eq(people.groupId, DEFAULT_GROUP_ID));
    await tx
      .insert(groups)
      .values({ id: DEFAULT_GROUP_ID, name: DEFAULT_GROUP_NAME })
      .onConflictDoUpdate({
        target: groups.id,
        set: { name: DEFAULT_GROUP_NAME },
      });

    if (normalized.people.length > 0) {
      await tx.insert(people).values(
        normalized.people.map((person) => ({
          id: person.id,
          groupId: DEFAULT_GROUP_ID,
          name: person.name,
          phone: person.phone,
          email: person.email,
          accountName: person.accountName,
          accountNumber: person.accountNumber,
          sortOrder: person.sortOrder,
        })),
      );
    }

    for (const bill of normalized.bills) {
      await tx.insert(bills).values({
        id: bill.id,
        groupId: DEFAULT_GROUP_ID,
        title: bill.title,
        totalAmount: bill.totalAmount,
        billDate: bill.date,
        note: bill.note,
        createdAt: new Date(bill.createdAt),
        updatedAt: new Date(bill.updatedAt),
      });

      if (bill.payers.length > 0) {
        await tx.insert(billPayers).values(
          bill.payers.map((payer) => ({
            id: payer.id,
            billId: bill.id,
            personId: payer.personId,
            amount: payer.amount,
          })),
        );
      }

      for (const split of bill.splits) {
        await tx.insert(billSplits).values({
          id: split.id,
          billId: bill.id,
          personId: split.personId,
          totalShareAmount: sum(split.lines.map((line) => line.amount)),
        });

        if (split.lines.length > 0) {
          await tx.insert(billSplitLines).values(
            split.lines.map((line) => ({
              id: line.id,
              billSplitId: split.id,
              label: line.label,
              amount: line.amount,
            })),
          );
        }
      }
    }
  });

  return normalized;
}
