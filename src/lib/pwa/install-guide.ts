/** Which steps to show depends on the browser, because each hides the option somewhere else. */
export type InstallPlace =
  | "ios-safari"
  | "ios-safari-old"
  | "ios-chrome"
  | "ios-other"
  | "android-chrome"
  | "android-samsung"
  | "android-other"
  | "in-app";

export type StepIcon = "more" | "dots" | "menu" | "share" | "add" | "done" | "browser";
export type InstallStep = {
  icon: StepIcon;
  text: string;
  /** Where to look, or what they will see. */
  hint?: string;
};

/** Safari 26 moved Share behind the three-dot button. */
const SAFARI_MOVED_SHARE = 26;

const IN_APP =
  /Instagram|FBAN|FBAV|FB_IAB|musical_ly|TikTok|BytedanceWebview|Snapchat|Line\/|Pinterest|LinkedInApp|Twitter/i;

/** Null on computers, where nobody needs a Home Screen icon. */
export function installPlace(device: {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
}): InstallPlace | null {
  const ua = device.userAgent;
  // iPads say they are Macs, but no Mac has a touch screen.
  const ios =
    /iPhone|iPad|iPod/.test(ua) ||
    (device.platform === "MacIntel" && device.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  if (!ios && !android) return null;

  if (IN_APP.test(ua)) return "in-app";

  if (android) {
    if (/; wv\)/.test(ua)) return "in-app";
    if (/SamsungBrowser/.test(ua)) return "android-samsung";
    if (/Firefox|EdgA|OPR|DuckDuckGo/.test(ua)) return "android-other";
    return "android-chrome";
  }

  if (/CriOS/.test(ua)) return "ios-chrome";
  if (/FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo/.test(ua)) return "ios-other";
  const safari = /Version\/(\d+)/.exec(ua);
  if (!safari) return "in-app";
  return Number(safari[1]) >= SAFARI_MOVED_SHARE ? "ios-safari" : "ios-safari-old";
}

const IOS_ADD: InstallStep = {
  icon: "add",
  text: "Tap Add to Home Screen",
  hint: "Scroll down past the row of apps to find it",
};

const ON_HOME_SCREEN = "Scribble is now on your Home Screen. Open it from there";

const IOS_LAST: InstallStep[] = [
  IOS_ADD,
  { icon: "done", text: "Tap Add at the top right", hint: ON_HOME_SCREEN },
];

const STEPS: Record<InstallPlace, InstallStep[]> = {
  "ios-safari": [
    { icon: "more", text: "Tap the three dots", hint: "Next to the address bar in Safari" },
    { icon: "share", text: "Tap Share", hint: "If you already see this icon, tap it instead of the dots" },
    IOS_ADD,
    {
      icon: "done",
      text: "Tap Add at the top right",
      hint: `Leave Open as Web App on. ${ON_HOME_SCREEN}`,
    },
  ],
  "ios-safari-old": [
    { icon: "share", text: "Tap Share", hint: "The square with an arrow, in the Safari bar" },
    ...IOS_LAST,
  ],
  "ios-chrome": [
    { icon: "share", text: "Tap Share", hint: "The square with an arrow, in the address bar" },
    ...IOS_LAST,
  ],
  "ios-other": [
    { icon: "menu", text: "Open the browser’s menu" },
    { icon: "share", text: "Tap Share", hint: "The square with an arrow" },
    ...IOS_LAST,
  ],
  "android-chrome": [
    { icon: "dots", text: "Tap the three dots", hint: "At the top right of Chrome" },
    { icon: "add", text: "Tap Add to Home screen", hint: "Near the bottom. It may say Install app" },
    { icon: "done", text: "Tap Install", hint: ON_HOME_SCREEN },
  ],
  "android-samsung": [
    { icon: "menu", text: "Tap the three lines", hint: "At the bottom right" },
    { icon: "add", text: "Tap Add page to, then Home screen" },
    { icon: "done", text: "Tap Add", hint: ON_HOME_SCREEN },
  ],
  "android-other": [
    { icon: "dots", text: "Open the browser’s menu", hint: "Usually three dots in a corner" },
    { icon: "add", text: "Tap Add to Home screen", hint: "It may say Install" },
    { icon: "done", text: "Tap Add", hint: ON_HOME_SCREEN },
  ],
  "in-app": [
    { icon: "more", text: "Tap the menu", hint: "Usually three dots in a top corner" },
    { icon: "browser", text: "Tap Open in browser", hint: "It may say Open in Safari or Open in Chrome" },
    { icon: "add", text: "Follow the steps there", hint: "Scribble will show you how to add it" },
  ],
};

export function installSteps(place: InstallPlace): InstallStep[] {
  return STEPS[place];
}

export type InstallHistory = { closed: number; lastClosed: number };

const DAY_MS = 86_400_000;
const WAIT_DAYS = 7;
/** After this many times the answer is no. The steps stay on Me. */
const MAX_TIMES = 3;

export function shouldAskToInstall(history: InstallHistory | null, now: number): boolean {
  if (!history) return true;
  return history.closed < MAX_TIMES && now - history.lastClosed >= WAIT_DAYS * DAY_MS;
}
