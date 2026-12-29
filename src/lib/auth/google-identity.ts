/** Public Google OAuth Web client ID. Safe to ship in the browser. */
export const GOOGLE_CLIENT_ID =
  "232965868590-3eeni3fb1pdc4l0v6srl6otbqgk216i6.apps.googleusercontent.com";

export const GOOGLE_GIS_SRC = "https://accounts.google.com/gsi/client";
export const GOOGLE_GIS_LOAD_TIMEOUT_MS = 8000;

export type GoogleCredentialResponse = {
  credential?: string;
  select_by?: string;
};

export type GoogleIdConfiguration = {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  nonce?: string;
  ux_mode?: "popup" | "redirect";
  auto_select?: boolean;
  cancel_on_tap_outside?: boolean;
  context?: "signin" | "signup" | "use";
  itp_support?: boolean;
  use_fedcm_for_button?: boolean;
};

export type GoogleButtonConfiguration = {
  type?: "standard" | "icon";
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill" | "circle" | "square";
  logo_alignment?: "left" | "center";
  width?: number;
  locale?: string;
};

export type GoogleAccountsId = {
  initialize: (config: GoogleIdConfiguration) => void;
  renderButton: (
    parent: HTMLElement,
    options: GoogleButtonConfiguration,
  ) => void;
  cancel: () => void;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

/** Optional public override. The committed client ID is the default. */
export function getGoogleClientId(
  override = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
): string {
  const value = override?.trim() ?? "";
  return value || GOOGLE_CLIENT_ID;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/** SHA-256 hex digest. Google receives this; Supabase receives the raw nonce. */
export async function hashGoogleNonce(nonce: string): Promise<string> {
  const encoded = new TextEncoder().encode(nonce);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return bytesToHex(new Uint8Array(digest));
}

/**
 * Raw nonce for Supabase, hashed nonce for Google Identity Services.
 * Matches the Supabase Google sign-in docs.
 */
export async function createGoogleNonce(): Promise<{
  nonce: string;
  hashedNonce: string;
}> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const nonce = btoa(String.fromCharCode(...bytes));
  const hashedNonce = await hashGoogleNonce(nonce);
  return { nonce, hashedNonce };
}

export function googleButtonWidth(containerWidth: number): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) return 320;
  return Math.max(200, Math.min(400, Math.round(containerWidth)));
}

let gisLoad: Promise<GoogleAccountsId> | null = null;

export function resetGoogleIdentityLoader() {
  gisLoad = null;
}

/** Load the GIS script once. Rejects if Google's script cannot start. */
export function loadGoogleIdentity(): Promise<GoogleAccountsId> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google sign-in needs a browser."));
  }
  const ready = window.google?.accounts?.id;
  if (ready) return Promise.resolve(ready);
  if (gisLoad) return gisLoad;

  gisLoad = new Promise<GoogleAccountsId>((resolve, reject) => {
    const finish = () => {
      const api = window.google?.accounts?.id;
      if (api) resolve(api);
      else reject(new Error("Google sign-in script did not start."));
    };

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_GIS_SRC}"]`,
    );
    const script = existing ?? document.createElement("script");
    const timer = window.setTimeout(() => {
      reject(new Error("Google sign-in script timed out."));
    }, GOOGLE_GIS_LOAD_TIMEOUT_MS);

    script.addEventListener(
      "load",
      () => {
        window.clearTimeout(timer);
        finish();
      },
      { once: true },
    );
    script.addEventListener(
      "error",
      () => {
        window.clearTimeout(timer);
        gisLoad = null;
        reject(new Error("Google sign-in script failed to load."));
      },
      { once: true },
    );

    if (!existing) {
      script.src = GOOGLE_GIS_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    } else if (window.google?.accounts?.id) {
      window.clearTimeout(timer);
      finish();
    }
  });

  return gisLoad;
}
