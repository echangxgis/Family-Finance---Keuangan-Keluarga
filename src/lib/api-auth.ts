import { getSession, getUserFamilyId } from "./auth";
import { NextResponse } from "next/server";

export async function requireAuth() {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const familyId = await getUserFamilyId(session.userId);
  if (!familyId) return { error: NextResponse.json({ error: "No family" }, { status: 403 }) };
  return { session, familyId };
}
