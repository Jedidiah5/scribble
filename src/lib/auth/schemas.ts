import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .email("Enter a valid email address")
  .max(320);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long");

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Add a name")
  .max(40, "Name is too long");

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: displayNameSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/** Kept so old invite helpers/tests do not break; sign-up no longer uses codes. */
export const inviteCodeSchema = z
  .string()
  .trim()
  .min(4, "Invite code is too short")
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, "Invite code has invalid characters");

export const loginSchema = signInSchema;

export const inviteRedeemSchema = z.object({
  email: emailSchema,
  code: inviteCodeSchema,
});
