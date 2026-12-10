export type InviteEmailResult = {
  configured: boolean;
  sent: boolean;
  reason?: string;
};

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Sends an employee activation email via Resend if configured.
 * Never pretends an email was sent when delivery is not configured.
 */
export async function sendInvitationEmail(opts: {
  to: string;
  employeeName: string;
  activationUrl: string;
}): Promise<InviteEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return {
      configured: false,
      sent: false,
      reason: "Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM in .env to send invitation emails automatically.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [opts.to],
        subject: "Set up your Akaal Management account",
        html: `<p>Hi ${opts.employeeName},</p><p>You have been invited to set up your employee account. Click the link below to set your password and activate your account (link expires in 48 hours):</p><p><a href="${opts.activationUrl}">${opts.activationUrl}</a></p>`,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { configured: true, sent: false, reason: `Email provider error (${res.status}): ${body}` };
    }
    return { configured: true, sent: true };
  } catch (err) {
    return { configured: true, sent: false, reason: (err as Error).message };
  }
}
