import { NextResponse } from "next/server";

import { oauthReadyQuerySchema } from "@/lib/auth/oauth";
import { probeOAuthProvider } from "@/lib/auth/oauth-ready";

export const instant = false;

/** Public check so the login screen can explain a disabled Google or Apple provider. */
export async function GET(request: Request) {
  const providerParam = new URL(request.url).searchParams.get("provider");
  const parsed = oauthReadyQuerySchema.safeParse({ provider: providerParam });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose Google or Apple." },
      { status: 400 },
    );
  }

  const result = await probeOAuthProvider(parsed.data.provider);
  return NextResponse.json(result);
}
