"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { saveSteps } from "@/lib/body/save-steps";
import {
  localISODate,
  overwriteDailySteps,
  parseStepsImportQuery,
} from "@/lib/body/steps-import";

export function StepsImportClient() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const parsed = parseStepsImportQuery(
      {
        count: params.get("count"),
        date: params.get("date"),
        source: params.get("source"),
      },
      localISODate(),
    );

    void (async () => {
      if (!parsed.ok) {
        if (alive) setError(parsed.error);
        return;
      }
      const result = await saveSteps({
        date: parsed.value.date,
        steps: overwriteDailySteps(null, parsed.value.count),
        source: parsed.value.source,
      });
      if (!alive) return;
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace("/today?steps=updated");
    })();

    return () => {
      alive = false;
    };
  }, [params, router]);

  if (error) {
    return (
      <p className="font-sans text-sm text-tomato">
        Could not import steps. {error}
      </p>
    );
  }

  return <p className="font-sans text-sm text-muted">Updating steps…</p>;
}
