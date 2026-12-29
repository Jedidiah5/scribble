import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-1 flex-col gap-4 px-4 py-10">
      <header>
        <p className="font-sans text-sm font-semibold uppercase tracking-widest text-muted">
          Scribble
        </p>
        <h1 className="mt-1 font-sans text-4xl font-semibold tracking-tight text-ink">About</h1>
      </header>

      <div className="rounded-2xl border border-black/[0.08] bg-card p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
        <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">Data sources</h2>
        <ul className="mt-3 flex flex-col gap-3 font-sans text-sm text-ink">
          <li>
            <strong>Open Food Facts</strong> — packaged product nutrition by
            barcode, licensed under the{" "}
            <a
              href="https://opendatacommons.org/licenses/odbl/"
              className="underline"
              target="_blank"
              rel="noreferrer"
            >
              Open Database License (ODbL)
            </a>
            . Contributions welcome at{" "}
            <a
              href="https://world.openfoodfacts.org"
              className="underline"
              target="_blank"
              rel="noreferrer"
            >
              openfoodfacts.org
            </a>
            .
          </li>
          <li>
            <strong>FAO / WAFCT</strong> — West African Food Composition Table
            values used for shared Nigerian and regional staples, including the
            on-device Local Mode library.
          </li>
          <li>
            <strong>CoFID</strong> — UK Composition of Foods Integrated Dataset
            for UK generic foods, including the on-device Local Mode library.
          </li>
          <li>
            <strong>USDA FoodData Central</strong> — generic US foods via the
            “Search online” button when local search has no good match (server
            route only; results are cached after you pick one).
          </li>
          <li>
            <strong>Talk to Fit 3D exercises</strong> — lift demos and the Train
            muscle-map body by Mustafa Cihat Aykaş, MIT licence. Player and clip
            data from{" "}
            <a
              href="https://github.com/cihataykas/talktofit-3d-exercises"
              className="underline"
              target="_blank"
              rel="noreferrer"
            >
              talktofit-3d-exercises
            </a>
            . Licence text:{" "}
            <a href="/licenses/talktofit-3d-exercises-MIT.txt" className="underline">
              MIT
            </a>
            .
          </li>
          <li>
            <strong>gym3d</strong> — equipment models used by those demos, MIT
            licence by devteamdrew. Licence text:{" "}
            <a href="/licenses/gym3d-MIT.txt" className="underline">
              MIT
            </a>
            .
          </li>
        </ul>
      </div>

      <div className="rounded-2xl border border-black/[0.08] bg-card p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
        <h2 className="font-sans text-2xl font-semibold tracking-tight text-ink">App</h2>
        <ul className="mt-3 flex flex-col gap-2 font-sans text-sm text-ink">
          <li>
            Scribble is a free installable PWA. Logging works offline; writes
            sync when you are back online.
          </li>
          <li>
            Barcode lookups hit Open Food Facts only when the product is not
            already in Scribble. Type-ahead search stays local.
          </li>
          <li>
            Calorie burn figures are estimates. Fixed targets do not double-count
            training; dynamic targets earn back a share of estimated burn.
          </li>
        </ul>
      </div>

      <Link
        href="/me"
        className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-black/[0.08] bg-card px-3 font-sans text-sm font-semibold"
      >
        Back to Me
      </Link>
    </main>
  );
}
