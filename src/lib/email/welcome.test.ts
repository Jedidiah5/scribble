import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isMissingWelcomeEmailColumn,
  sendWelcomeEmailOnce,
  welcomeEmailHtml,
  welcomeEmailText,
  type WelcomeClaimResult,
  type WelcomeEmailDeps,
} from "./welcome";

type MemoryRow = {
  sentAt: string | null;
};

function createMemoryDeps(options?: {
  apiKey?: string | undefined;
  email?: string | null;
  displayName?: string | null;
  missingColumn?: boolean;
  sendOk?: boolean;
  rows?: Map<string, MemoryRow>;
}): WelcomeEmailDeps & {
  sends: string[];
  rows: Map<string, MemoryRow>;
} {
  const rows = options?.rows ?? new Map<string, MemoryRow>([
    ["user-1", { sentAt: null }],
  ]);
  const sends: string[] = [];

  return {
    apiKey: options && "apiKey" in options ? options.apiKey : "re_test",
    sends,
    rows,
    log: () => {},
    now: () => new Date("2026-12-30T12:00:00.000Z"),
    async loadRecipient() {
      if (options?.email === null) return null;
      return {
        email: options?.email ?? "new@example.com",
        displayName: options?.displayName ?? "Ada",
      };
    },
    async claimSlot(userId, sentAt): Promise<WelcomeClaimResult> {
      if (options?.missingColumn) return "missing-column";
      const row = rows.get(userId);
      if (!row) return "no-profile";
      if (row.sentAt != null) return "already";
      row.sentAt = sentAt;
      return "claimed";
    },
    async releaseSlot(userId) {
      const row = rows.get(userId);
      if (row) row.sentAt = null;
    },
    async send(input) {
      sends.push(input.to);
      return options?.sendOk ?? true;
    },
  };
}

describe("sendWelcomeEmailOnce", () => {
  it("skips Local Mode users without claiming or sending", async () => {
    const deps = createMemoryDeps();
    const outcome = await sendWelcomeEmailOnce(
      { id: "user-1", mode: "local" },
      deps,
    );

    assert.equal(outcome, "skipped-local");
    assert.equal(deps.sends.length, 0);
    assert.equal(deps.rows.get("user-1")?.sentAt, null);
  });

  it("skips when RESEND_API_KEY is missing", async () => {
    const deps = createMemoryDeps({ apiKey: undefined });
    const outcome = await sendWelcomeEmailOnce(
      { id: "user-1", mode: "remote" },
      deps,
    );

    assert.equal(outcome, "skipped-no-key");
    assert.equal(deps.sends.length, 0);
    assert.equal(deps.rows.get("user-1")?.sentAt, null);
  });

  it("skips when the welcome column is not in the database yet", async () => {
    const deps = createMemoryDeps({ missingColumn: true });
    const outcome = await sendWelcomeEmailOnce(
      { id: "user-1", mode: "remote" },
      deps,
    );

    assert.equal(outcome, "skipped-missing-column");
    assert.equal(deps.sends.length, 0);
  });

  it("sends once and records the claim", async () => {
    const deps = createMemoryDeps();
    const first = await sendWelcomeEmailOnce(
      { id: "user-1", mode: "remote" },
      deps,
    );
    const second = await sendWelcomeEmailOnce(
      { id: "user-1", mode: "remote" },
      deps,
    );

    assert.equal(first, "sent");
    assert.equal(second, "skipped-already");
    assert.deepEqual(deps.sends, ["new@example.com"]);
    assert.equal(deps.rows.get("user-1")?.sentAt, "2026-12-30T12:00:00.000Z");
  });

  it("lets only one concurrent caller send", async () => {
    const deps = createMemoryDeps();
    const [a, b] = await Promise.all([
      sendWelcomeEmailOnce({ id: "user-1", mode: "remote" }, deps),
      sendWelcomeEmailOnce({ id: "user-1", mode: "remote" }, deps),
    ]);

    const outcomes = [a, b].sort();
    assert.deepEqual(outcomes, ["sent", "skipped-already"]);
    assert.equal(deps.sends.length, 1);
  });

  it("releases the slot when Resend fails so a later sign-in can retry", async () => {
    const deps = createMemoryDeps({ sendOk: false });
    const failed = await sendWelcomeEmailOnce(
      { id: "user-1", mode: "remote" },
      deps,
    );

    assert.equal(failed, "failed");
    assert.equal(deps.rows.get("user-1")?.sentAt, null);

    deps.send = async (input) => {
      deps.sends.push(input.to);
      return true;
    };

    const retried = await sendWelcomeEmailOnce(
      { id: "user-1", mode: "remote" },
      deps,
    );
    assert.equal(retried, "sent");
    assert.equal(deps.sends.length, 2);
  });
});

describe("isMissingWelcomeEmailColumn", () => {
  it("detects Postgres and PostgREST missing-column errors", () => {
    assert.equal(
      isMissingWelcomeEmailColumn({
        code: "42703",
        message: "column profiles.welcome_email_sent_at does not exist",
      }),
      true,
    );
    assert.equal(
      isMissingWelcomeEmailColumn({
        code: "PGRST204",
        message:
          "Could not find the 'welcome_email_sent_at' column of 'profiles' in the schema cache",
      }),
      true,
    );
    assert.equal(
      isMissingWelcomeEmailColumn({ code: "42501", message: "permission denied" }),
      false,
    );
  });
});

describe("welcome email copy", () => {
  it("covers the product, home screen tip, and reply invite", () => {
    const text = welcomeEmailText("Ada");
    const html = welcomeEmailHtml("Ada <script>");

    assert.match(text, /Hi Ada/);
    assert.match(text, /set by set/);
    assert.match(text, /Nigerian and UK meals/);
    assert.match(text, /barcode/);
    assert.match(text, /weight, waist, and steps/);
    assert.match(text, /Home Screen/);
    assert.match(text, /reply to this email/);
    assert.match(text, /https:\/\/getscribble.fit/);
    assert.doesNotMatch(text, /no sign-up needed/i);

    assert.match(html, /Hi Ada &lt;script&gt;/);
    assert.match(html, /background:#ffffff/);
    assert.match(html, /color:#0B0B0C/);
    assert.doesNotMatch(html, /#39FF14|#00FF00|acid green/i);
  });
});
