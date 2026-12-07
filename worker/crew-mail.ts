// Email for The Crew's sign-in links. The CREW_MAIL send_email binding first (Cloudflare Email Service, from
// CREW_MAIL_FROM on marea-dvipa.uk), else Resend when RESEND_API_KEY is set. On a laptop, CREW_MAIL_DEV=log prints
// the link instead of sending it. Until one of these is set up, the crew pages hide every email option.
import { EmailMessage } from "cloudflare:email";
import { createMimeMessage } from "mimetext";

export type MailEnv = Env & {
  CREW_MAIL?: { send(message: EmailMessage): Promise<unknown> };
  CREW_MAIL_FROM?: string;
  CREW_MAIL_DEV?: string;
};
export type Mail = { to: string; subject: string; text: string };

const isLocal = (request: Request) => ["localhost", "127.0.0.1"].includes(new URL(request.url).hostname);

/** log-only mail works on localhost alone, so a stray CREW_MAIL_DEV in production never "sends" by printing */
export const devMail = (env: MailEnv, request: Request) => env.CREW_MAIL_DEV === "log" && isLocal(request);

export function mailReady(env: MailEnv, request: Request) {
  if (devMail(env, request)) return true;
  return !!env.CREW_MAIL_FROM && (!!env.CREW_MAIL || !!env.RESEND_API_KEY);
}

/** "The Crew <crew@marea-dvipa.uk>" → { name, addr } */
function sender(from: string) {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  return m ? { name: m[1], addr: m[2] } : { name: "The Crew", addr: from.trim() };
}

export async function sendMail(env: MailEnv, request: Request, mail: Mail): Promise<void> {
  // .invalid is reserved (RFC 2606): nothing there can receive mail, so fail as a real send would
  if (/\.invalid$/i.test(mail.to)) throw new Error("Undeliverable: .invalid is a reserved domain");
  if (devMail(env, request)) {
    console.log(`[crew mail] to ${mail.to}: ${mail.subject}\n${mail.text}`);
    return;
  }
  const from = sender(env.CREW_MAIL_FROM ?? "");
  if (env.CREW_MAIL) {
    const mime = createMimeMessage();
    mime.setSender(from);
    mime.setRecipient(mail.to);
    mime.setSubject(mail.subject);
    mime.addMessage({ contentType: "text/plain", data: mail.text });
    await env.CREW_MAIL.send(new EmailMessage(from.addr, mail.to, mime.asRaw()));
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.CREW_MAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text }),
  });
  if (!res.ok) throw new Error(`Resend failed: ${res.status} ${await res.text()}`);
}

export const signinMail = (to: string, url: string): Mail => ({
  to,
  subject: "Your sign-in link for The Crew",
  text: `Open this link within 15 minutes to sign in to The Crew on this device:\n\n${url}\n\nIf you didn't ask for it, you can ignore this email.`,
});

export const inviteMail = (to: string, inviter: string, crew: string, url: string): Mail => ({
  to,
  subject: `${inviter} invited you to ${crew}`,
  text: `${inviter} invited you to join ${crew}, a team in The Crew that works on Brighton and Hove projects together.\n\nOpen this link within 7 days to join. You'll pick a crew name, and this email address becomes your sign-in:\n\n${url}\n\nIf you weren't expecting it, you can ignore this email.`,
});

export const confirmMail = (to: string, url: string): Mail => ({
  to,
  subject: "Confirm your email for The Crew",
  text: `Open this link within 15 minutes to confirm your email for The Crew:\n\n${url}\n\nIf you didn't ask for it, you can ignore this email.`,
});
