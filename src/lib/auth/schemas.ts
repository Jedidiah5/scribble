import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address")
  .max(320);

export const inviteCodeSchema = z
  .string()
  .trim()
  .min(4, "Invite code is too short")
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, "Invite code has invalid characters");

export const loginSchema = z.object({
  email: emailSchema,
});

export const inviteRedeemSchema = z.object({
  email: emailSchema,
  code: inviteCodeSchema,
});
