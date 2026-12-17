import { CourierAssistance } from "@/components/courier-assistance";

export default async function Page({ searchParams }: { searchParams: Promise<{ month?: string; status?: string; page?: string }> }) {
  const { month, status, page } = await searchParams;
  return <CourierAssistance channel="admin" month={month} status={status} page={page}/>;
}
