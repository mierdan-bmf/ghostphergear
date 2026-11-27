import "server-only";
import nodemailer from "nodemailer";

type Mail = { to: string; subject: string; text: string; html?: string };

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

export function emailConfigured() {
  return Boolean(process.env.SMTP_HOST);
}

/** Sends an email, or logs it to the server console when SMTP isn't configured. Never throws. */
export async function sendEmail(mail: Mail) {
  const t = getTransporter();
  if (!t) {
    console.info(`\n[email not sent — SMTP not configured]\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`);
    return false;
  }
  try {
    await t.sendMail({ from: process.env.EMAIL_FROM, ...mail });
    return true;
  } catch (err) {
    console.error("[email] send failed", err);
    return false;
  }
}
