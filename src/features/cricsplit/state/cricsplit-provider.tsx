"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { saveCricSplitData } from "@/app/actions";
import { createId } from "@/lib/cricsplit/ids";
import type { Bill, CricSplitData, Person } from "@/lib/cricsplit/types";

type PersonDraft = {
  name: string;
  phone: string;
  email: string;
  accountName: string;
  accountNumber: string;
};

type CricSplitContextValue = {
  data: CricSplitData;
  people: Person[];
  includeAccounts: boolean;
  notice: string;
  isPending: boolean;
  setIncludeAccounts: (include: boolean) => void;
  setNotice: (notice: string) => void;
  updateData: (data: CricSplitData) => void;
  addPerson: (draft: PersonDraft) => boolean;
  updatePerson: (personId: string, field: keyof Person, value: string) => void;
  deletePerson: (personId: string) => void;
  reorderPeople: (people: Person[]) => void;
  upsertBill: (bill: Bill, options?: { silent?: boolean }) => void;
  deleteBill: (billId: string) => void;
};

const CricSplitContext = createContext<CricSplitContextValue | null>(null);

function sortPeople(people: Person[]) {
  return [...people].sort((a, b) => a.sortOrder - b.sortOrder);
}

function normalizePeopleOrder(people: Person[]) {
  return people.map((person, index) => ({ ...person, sortOrder: index }));
}

function normalizeData(data: CricSplitData): CricSplitData {
  return {
    people: normalizePeopleOrder(sortPeople(data.people)),
    bills: data.bills,
  };
}

export function CricSplitProvider({
  initialData,
  children,
}: {
  initialData: CricSplitData;
  children: ReactNode;
}) {
  const [data, setData] = useState<CricSplitData>(() => normalizeData(initialData));
  const [includeAccounts, setIncludeAccounts] = useState(true);
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();
  const people = useMemo(() => sortPeople(data.people), [data.people]);

  useEffect(() => {
    window.localStorage.setItem("cricsplit-data", JSON.stringify(data));
    const timeout = window.setTimeout(() => {
      startTransition(async () => {
        try {
          await saveCricSplitData(data);
          setNotice("Saved");
        } catch {
          setNotice("Saved on this device. Database sync needs setup.");
        }
      });
    }, 600);

    return () => window.clearTimeout(timeout);
  }, [data]);

  useEffect(() => {
    if (!notice) {
      return;
    }

    const timeout = window.setTimeout(() => setNotice(""), 2200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  function updateData(nextData: CricSplitData) {
    setData(normalizeData(nextData));
  }

  function addPerson(draft: PersonDraft) {
    const name = draft.name.trim();

    if (!name) {
      setNotice("Name is required");
      return false;
    }

    updateData({
      ...data,
      people: [
        ...people,
        {
          id: createId("person"),
          name,
          phone: draft.phone.trim() || undefined,
          email: draft.email.trim() || undefined,
          accountName: draft.accountName.trim() || undefined,
          accountNumber: draft.accountNumber.trim() || undefined,
          sortOrder: people.length,
        },
      ],
    });
    setNotice(`${name} added`);
    return true;
  }

  function updatePerson(personId: string, field: keyof Person, value: string) {
    updateData({
      ...data,
      people: people.map((person) =>
        person.id === personId ? { ...person, [field]: value } : person,
      ),
    });
  }

  function deletePerson(personId: string) {
    updateData({
      people: people.filter((person) => person.id !== personId),
      bills: data.bills.map((bill) => ({
        ...bill,
        payers: bill.payers.filter((payer) => payer.personId !== personId),
        splits: bill.splits.filter((split) => split.personId !== personId),
      })),
    });
  }

  function reorderPeople(nextPeople: Person[]) {
    updateData({ ...data, people: normalizePeopleOrder(nextPeople) });
  }

  function upsertBill(bill: Bill, options?: { silent?: boolean }) {
    const now = new Date().toISOString();

    updateData({
      ...data,
      bills: [
        {
          ...bill,
          createdAt: bill.createdAt || now,
          updatedAt: now,
        },
        ...data.bills.filter((item) => item.id !== bill.id),
      ],
    });

    if (!options?.silent) {
      setNotice("Bill saved");
    }
  }

  function deleteBill(billId: string) {
    updateData({
      ...data,
      bills: data.bills.filter((bill) => bill.id !== billId),
    });
    setNotice("Bill deleted");
  }

  return (
    <CricSplitContext.Provider
      value={{
        data,
        people,
        includeAccounts,
        notice,
        isPending,
        setIncludeAccounts,
        setNotice,
        updateData,
        addPerson,
        updatePerson,
        deletePerson,
        reorderPeople,
        upsertBill,
        deleteBill,
      }}
    >
      {children}
    </CricSplitContext.Provider>
  );
}

export function useCricSplit() {
  const context = useContext(CricSplitContext);

  if (!context) {
    throw new Error("useCricSplit must be used inside CricSplitProvider");
  }

  return context;
}
