import { z } from "zod";
import { validatePostcode } from "./countries";

export const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200);
export const password = z.string().min(8, "Use at least 8 characters.").max(200);
export const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .refine((v) => /^\+?\d{7,15}$/.test(v), "Enter a valid phone number with country code.");

const text = (max: number, label: string) => z.string().trim().min(1, `Enter ${label}.`).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal("")).transform((v) => v || undefined);

export const addressSchema = z
  .object({
    name: text(120, "a full name"),
    phone,
    line1: text(200, "an address"),
    line2: optionalText(200),
    city: text(100, "a city"),
    state: optionalText(100),
    postcode: z.string().trim().max(12),
    country: z.string().length(2, "Choose a country."),
  })
  .superRefine((a, ctx) => {
    if (!validatePostcode(a.country, a.postcode))
      ctx.addIssue({ code: "custom", path: ["postcode"], message: "Enter a valid postcode for this country." });
    if (a.country === "MY" && !a.state) ctx.addIssue({ code: "custom", path: ["state"], message: "Choose a state." });
  });

export const checkoutSchema = z.object({
  idempotencyKey: z.string().min(10).max(100),
  email,
  phone,
  items: z.array(z.object({ variantId: z.string().min(1).max(50), quantity: z.number().int().min(1).max(10) })).min(1).max(50),
  shipping: addressSchema,
  billingSame: z.boolean(),
  billing: z
    .object({
      name: text(120, "a billing name"),
      line1: text(200, "a billing address"),
      line2: optionalText(200),
      city: text(100, "a billing city"),
      state: optionalText(100),
      postcode: z.string().trim().max(12),
      country: z.string().length(2),
    })
    .nullable(),
  shippingRateId: z.string().min(1, "Choose a shipping method."),
  discountCode: optionalText(40),
  displayCurrency: z.string().length(3),
  note: optionalText(500),
  createAccount: z.boolean().optional(),
  marketingOptIn: z.boolean().optional(),
});

export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
