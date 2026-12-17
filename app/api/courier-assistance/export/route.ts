import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { assistanceAccess, assistanceCells, assistanceHeaders, assistanceMonth, loadAssistanceReport } from "@/lib/courier-assistance";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const access = await assistanceAccess("admin");
  if (!access) return NextResponse.json({ error: "Akses pengelola diperlukan." }, { status: 403 });
  if (!access.db) return NextResponse.json({ error: "Penyimpanan belum siap." }, { status: 503 });
  const month = assistanceMonth(request.nextUrl.searchParams.get("month"));
  const rows = await loadAssistanceReport(access.db, month);
  if (!rows) return NextResponse.json({ error: "Rekap belum dapat dimuat." }, { status: 503 });
  const sheet = XLSX.utils.aoa_to_sheet([assistanceHeaders.slice(), ...rows.map((row, index) => assistanceCells(row, index + 1))]);
  sheet["!cols"] = [13, 6, 16, 14, 27, 10, 24].map(wch => ({ wch }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Rekap Frelance");
  const content: ArrayBuffer = XLSX.write(book, { type: "array", bookType: "xlsx" });
  return new NextResponse(content, { headers: {
    "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "Content-Disposition": `attachment; filename="rekap-frelance-${month}.xlsx"`,
    "Cache-Control": "private, no-store",
  } });
}