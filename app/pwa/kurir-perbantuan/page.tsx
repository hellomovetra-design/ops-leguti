import { CourierAssistance } from "@/components/courier-assistance";

import { MobileRequestApp } from "@/components/mobile-request-app";
import { assistanceAccess } from "@/lib/courier-assistance";
import { redirect } from "next/navigation";

export default async function Page({ searchParams }: { searchParams: Promise<{ month?: string; status?: string }> }) {
  const { month, status } = await searchParams;
  if (!await assistanceAccess("pwa")) redirect("/pwa");
  return <MobileRequestApp canAccessAssistance assistance={<CourierAssistance channel="pwa" month={month} status={status}/>}/>;
}
