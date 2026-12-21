import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { poSessions } from "@/db/schema";

export type PoSessionRow = {
  id: number;
  name: string;
  closesOn: string;
  deliveryOn: string | null;
  notes: string | null;
};

export async function listPoSessions(userId: string): Promise<PoSessionRow[]> {
  return db
    .select({
      id: poSessions.id,
      name: poSessions.name,
      closesOn: poSessions.closesOn,
      deliveryOn: poSessions.deliveryOn,
      notes: poSessions.notes,
    })
    .from(poSessions)
    .where(eq(poSessions.userId, userId))
    .orderBy(desc(poSessions.closesOn));
}

export async function getPoSession(userId: string, id: number) {
  const [row] = await db
    .select()
    .from(poSessions)
    .where(and(eq(poSessions.userId, userId), eq(poSessions.id, id)));
  return row ?? null;
}
