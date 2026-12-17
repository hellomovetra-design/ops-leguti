import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth-token";
import { linkedEmployee } from "@/lib/employee-access";
import { sanctionRecorder } from "@/lib/employee-sanctions";
import { getSupabaseServerClient } from "@/lib/supabase";

export type AssistanceChannel = "pwa" | "admin";
export const ASSISTANCE_RATE = 1800;

export async function assistanceAccess(channel: AssistanceChannel) {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value, process.env.INTERNAL_AUTH_SECRET);
  if (!session) return null;
  const admin = ["super_admin", "admin", "spv"].includes(session.role);
  if (channel === "admin" && !admin) return null;
  const db = process.env.SUPABASE_SERVICE_ROLE_KEY ? getSupabaseServerClient() : null;
  if (admin) return { session, db, admin };
  if (!db || !sanctionRecorder(await linkedEmployee(db, session.email))) return null;
  return { session, db, admin };
}


export const assistanceDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
});
export const assistanceHeaders = ["TGL", "NO", "NIK", "ID", "NAMA", "SUKSES", "LEADER"] as const;

export function assistanceMonth(value: unknown) {
  return typeof value === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(value)
    ? value : assistanceDateFormat.format(new Date()).slice(0, 7);
}

type AssistanceRow = {
  work_date: string;
  tgr_id: string;
  nik: string;
  worker_name: string;
  successful: number;
  leader: string;
  rate: number;
};

export function assistanceCells(row: AssistanceRow, number: number) {
  return [row.work_date, number, row.nik, row.tgr_id, row.worker_name, row.successful, row.leader];
}

export async function loadAssistanceReport(db: NonNullable<ReturnType<typeof getSupabaseServerClient>>, month: string) {
  const end = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 1)).toISOString().slice(0, 10);
  const rows: AssistanceRow[] = [];
  const batchSize = 500;
  for (let offset = 0; ; offset += batchSize) {
    const result = await db.from("ops_assistance_deliveries")
      .select("work_date,tgr_id,nik,worker_name,successful,leader,rate")
      .gte("work_date", month + "-01").lt("work_date", end)
      .order("work_date").order("tgr_id").range(offset, offset + batchSize - 1);
    if (result.error) return null;
    const batch = result.data ?? [];
    rows.push(...batch);
    if (batch.length < batchSize) return rows;
  }
}