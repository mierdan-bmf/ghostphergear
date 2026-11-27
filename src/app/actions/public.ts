"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";
import { getSettings } from "@/lib/settings";

export type FormState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

export async function subscribeNewsletter(_: FormState, formData: FormData): Promise<FormState> {
  if (!rateLimit(`news:${await clientIp()}`, 5, 60_000)) return { ok: false, message: "Too many attempts. Try again in a minute." };
  if (formData.get("company")) return { ok: true, message: "You're on the list." }; // honeypot
  const parsed = z.string().trim().toLowerCase().email().max(200).safeParse(formData.get("email"));
  if (!parsed.success) return { ok: false, message: "Enter a valid email address." };
  await db.newsletterSubscriber.upsert({
    where: { email: parsed.data },
    update: { unsubscribedAt: null },
    create: { email: parsed.data, source: String(formData.get("source") || "footer").slice(0, 40) },
  });
  return { ok: true, message: "You're on the list. We'll email you before the next drop." };
}

const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  phone: z.string().trim().max(30).optional(),
  subject: z.string().trim().min(1, "Choose a subject.").max(120),
  orderNumber: z.string().trim().max(20).optional(),
  message: z.string().trim().min(10, "Tell us a bit more (at least 10 characters).").max(4000),
});

export async function sendContactMessage(_: FormState, formData: FormData): Promise<FormState> {
  if (!rateLimit(`contact:${await clientIp()}`, 4, 10 * 60_000))
    return { ok: false, message: "You've sent several messages. Try again later or email us directly." };
  if (formData.get("company")) return { ok: true, message: "Message sent." };
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Check the highlighted fields.", errors };
  }
  const m = await db.contactMessage.create({
    data: { ...parsed.data, phone: parsed.data.phone || null, orderNumber: parsed.data.orderNumber || null },
  });
  const settings = await getSettings();
  if (settings.supportEmail) {
    await sendEmail({
      to: settings.supportEmail,
      subject: `[Contact] ${m.subject} — ${m.name}`,
      text: `${m.message}\n\nFrom: ${m.name} <${m.email}> ${m.phone ?? ""}\nOrder: ${m.orderNumber ?? "-"}`,
    });
  }
  return { ok: true, message: "Message sent. We usually reply within one business day." };
}
