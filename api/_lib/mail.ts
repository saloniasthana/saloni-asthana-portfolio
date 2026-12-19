import { Resend } from 'resend';
import type { Letter } from '../../src/lib/schema.js';

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Emails a letter to Saloni. Replying to the email answers the visitor directly. */
export async function sendLetter(letter: Letter): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.OWL_TO;
  if (!key || !to) throw new Error('RESEND_API_KEY or OWL_TO is not set');
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    // until a domain is verified in Resend, its shared onboarding address is the only sender allowed
    from: process.env.OWL_FROM || 'Owl Post <onboarding@resend.dev>',
    to: [to],
    replyTo: letter.email,
    subject: `🦉 Owl post from ${letter.name}`,
    text: `${letter.message}\n\n— ${letter.name} <${letter.email}>\nSent from the Owl Tower on your portfolio.`,
    html: `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.6;color:#2b1d10">
      <p style="white-space:pre-wrap">${escapeHtml(letter.message)}</p>
      <p>— ${escapeHtml(letter.name)} &lt;<a href="mailto:${escapeHtml(letter.email)}">${escapeHtml(letter.email)}</a>&gt;</p>
      <p style="color:#8a6a3a;font-size:13px">Sent from the Owl Tower on your portfolio. Reply to this email to answer.</p>
    </div>`,
  });
  if (error) throw new Error(`Resend: ${error.message}`);
}
