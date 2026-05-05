export type Person = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  accountName?: string;
  accountNumber?: string;
  sortOrder: number;
};

export type BillPayer = {
  id: string;
  personId: string;
  amount: number;
};

export type SplitLine = {
  id: string;
  label: string;
  amount: number;
};

export type BillSplit = {
  id: string;
  personId: string;
  lines: SplitLine[];
};

export type Bill = {
  id: string;
  title: string;
  totalAmount: number;
  date: string;
  note?: string;
  payers: BillPayer[];
  splits: BillSplit[];
  createdAt: string;
  updatedAt: string;
};

export type CricSplitData = {
  people: Person[];
  bills: Bill[];
};

export type Settlement = {
  fromPersonId: string;
  toPersonId: string;
  amount: number;
};

