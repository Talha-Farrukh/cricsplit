"use server";

import { revalidatePath } from "next/cache";
import type { CricSplitData } from "@/lib/cricsplit/types";
import {
  getCricSplitData as readCricSplitData,
  saveCricSplitData as writeCricSplitData,
} from "@/lib/db/storage";

export async function getCricSplitData() {
  return readCricSplitData();
}

export async function saveCricSplitData(data: CricSplitData) {
  const saved = await writeCricSplitData(data);
  revalidatePath("/");
  return saved;
}

