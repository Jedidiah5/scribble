"use client";

import { useEffect, useState } from "react";

import { isFavourite, toggleFavourite } from "@/lib/food/favourites";
import { idToLog } from "@/lib/food/server-catalog";

/** Keeps a food under Favourites. */
export function FavouriteStar({ foodId, name }: { foodId: string; name: string }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    let alive = true;
    idToLog(foodId)
      .then(isFavourite)
      .then((kept) => alive && setOn(kept))
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, [foodId]);

  const toggle = async () => {
    setOn(!on);
    const result = await idToLog(foodId).then(toggleFavourite).catch(() => null);
    setOn(result?.ok ? result.favourited : on);
  };

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Keep ${name} in favourites`}
      onClick={() => void toggle()}
      className="btn-quiet grid size-11 place-items-center rounded-full"
    >
      <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
        <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
      </svg>
    </button>
  );
}
