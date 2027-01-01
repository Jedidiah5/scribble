import { NextResponse } from "next/server";

import { getServerAppUser } from "@/lib/auth/app-user-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { addMissingExercises } from "@/lib/train/exercise-catalog";

export const instant = false;

/** Put any exercise the app ships, and the server lacks, into the shared library. */
export async function POST() {
  const user = await getServerAppUser();
  if (!user || user.mode !== "remote") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json({ added: await addMissingExercises(createAdminClient()) });
  } catch (err) {
    console.error("Exercises could not be added", err);
    return NextResponse.json({ error: "Couldn't load the exercises." }, { status: 503 });
  }
}
