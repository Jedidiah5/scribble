/** User-facing food copy. Keep server/config details in the console. */

export const MANUAL_LABEL_MESSAGE =
  "We couldn't find this product. Enter the nutrition from the label (per 100 g).";

export const BARCODE_LOOKUP_FAILED =
  "Couldn't look up this barcode. Check your connection and try again.";

export const ONLINE_SEARCH_UNAVAILABLE =
  "Online search isn't available right now. Try again in a moment.";

export const SAVE_FOOD_FAILED = "Couldn't save that food. Try again.";

const DEVELOPER_FOOD_ERROR =
  /connect the scribble server|usda_api_key|service role|not configured|unauthorized|scribble's server/i;

export function friendlyFoodError(
  raw: string | null | undefined,
  fallback: string,
): string {
  const message = raw?.trim() ?? "";
  if (!message || DEVELOPER_FOOD_ERROR.test(message)) return fallback;
  return message;
}
