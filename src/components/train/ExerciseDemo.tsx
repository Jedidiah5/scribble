"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { demoPosterUrl } from "@/lib/train/exercise-demos";
import type { FigureSex } from "@/lib/train/figure-sex";
import { DemoNote } from "./DemoNote";

const ExerciseDemoCanvas = dynamic(
  () =>
    import("./ExerciseDemoCanvas")
      .then((mod) => mod.ExerciseDemoCanvas)
      // Offline before the 3D code was ever fetched: the still stays up.
      .catch(() => OfflineNote),
  { ssr: false, loading: () => <DemoNote>Loading 3D…</DemoNote> },
);

function OfflineNote() {
  return <DemoNote>3D demo needs a connection the first time</DemoNote>;
}

type Props = { clipId: string; shares: number[]; sex: FigureSex };

export function ExerciseDemo(props: Props) {
  return <Demo key={`${props.sex}:${props.clipId}`} {...props} />;
}

/** The still shows at once. The 3D demo fades in over it when it is ready. */
function Demo({ clipId, shares, sex }: Props) {
  const [ready, setReady] = useState(false);
  return (
    <div className="relative h-64 overflow-hidden rounded-2xl bg-card ring-1 ring-inset ring-line sm:h-72">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={demoPosterUrl(clipId, sex)}
        alt=""
        className={`pointer-events-none absolute inset-0 h-full w-full object-contain p-2 transition-opacity duration-300 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
      />
      <ExerciseDemoCanvas
        clipId={clipId}
        sharesKey={shares.join(",")}
        sex={sex}
        onReady={setReady}
      />
    </div>
  );
}
