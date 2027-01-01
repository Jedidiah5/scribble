"use client";

import { InkBubble } from "@/components/ui/InkBubble";
import type { Remark } from "@/lib/mascot/remarks";

/** What Scribby says on Today: the fact first, then the joke. */
export function SpeechBubble({ remark, open }: { remark: Remark | null; open: boolean }) {
  return (
    <div role="status" className="pointer-events-none absolute -inset-x-8 bottom-[calc(100%-34px)] z-10 flex justify-center">
      {remark ? (
        <InkBubble open={open}>
          {remark.fact ? (
            <p className="text-[13px] font-semibold tabular-nums text-muted">{remark.fact}</p>
          ) : null}
          <p className="text-balance text-[15.5px] font-semibold leading-tight text-ink">
            {remark.text}
          </p>
        </InkBubble>
      ) : null}
    </div>
  );
}
