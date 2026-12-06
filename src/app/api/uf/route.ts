import { NextResponse } from "next/server";
import { getDailyUf } from "@/lib/uf";

export async function GET() {
  const uf = await getDailyUf();
  return NextResponse.json(uf);
}
