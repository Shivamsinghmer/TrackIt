import { Resend } from "resend";

/**
 * Match notification email.
 *
 * Deliberately does NOT include the finder's name, email, or any contact
 * detail: the recipient has not yet proven ownership, and leaking the finder's
 * identity to anyone who filed a vaguely similar report is exactly the failure
 * this product's claim-verification step exists to prevent. The email links
 * back into the app, where the real handover flow lives.
 */

export type MatchEmailInput = {
  to: string;
  lostTitle: string;
  foundTitle: string;
  foundLocation: string | null;
  similarity: number;
  itemUrl: string;
};

export function appUrl(path = "/") {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null) ??
    "http://localhost:3000";
  return new URL(path, base).toString();
}

export async function sendMatchEmail(input: MatchEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[notify] RESEND_API_KEY not set — skipping match email");
    return { sent: false, reason: "no-api-key" as const };
  }

  const from = process.env.RESEND_FROM ?? "TrackIt Campus <onboarding@resend.dev>";
  const resend = new Resend(apiKey);
  const pct = Math.round(input.similarity * 100);
  const whereLine = input.foundLocation
    ? `Handed in near ${escapeHtml(input.foundLocation)}.`
    : "No location was given.";

  try {
    const { error } = await resend.emails.send({
      from,
      to: input.to,
      subject: `Possible match for your lost ${input.lostTitle}`,
      text: [
        `Someone just handed in an item that looks like your report "${input.lostTitle}".`,
        ``,
        `Found item: ${input.foundTitle}`,
        input.foundLocation ? `Handed in near: ${input.foundLocation}` : `Location: not given`,
        `Match confidence: ${pct}%`,
        ``,
        `Check it here: ${input.itemUrl}`,
        ``,
        `This is an automatic match, not a confirmation. You'll be asked a couple`,
        `of ownership questions before anything is handed over.`,
      ].join("\n"),
      html: `
        <div style="font-family:ui-sans-serif,system-ui,sans-serif;color:#1a1a17;background:#f5f3ee;padding:32px">
          <div style="max-width:520px;margin:0 auto;background:#faf9f6;border:1px solid #e2e2e2;padding:28px">
            <p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#6f6b62">TrackIt Campus</p>
            <h1 style="margin:0 0 16px;font-size:22px;font-weight:600">Possible match for your lost item</h1>
            <p style="margin:0 0 20px;line-height:1.6;color:#3d3a33">
              Someone just handed in an item that looks like your report
              &ldquo;<strong>${escapeHtml(input.lostTitle)}</strong>&rdquo;.
            </p>
            <table style="width:100%;border-collapse:collapse;margin:0 0 20px">
              <tr><td style="padding:6px 0;color:#6f6b62">Found item</td><td style="padding:6px 0;font-weight:600">${escapeHtml(input.foundTitle)}</td></tr>
              <tr><td style="padding:6px 0;color:#6f6b62">Where</td><td style="padding:6px 0">${whereLine}</td></tr>
              <tr><td style="padding:6px 0;color:#6f6b62">Confidence</td><td style="padding:6px 0">${pct}%</td></tr>
            </table>
            <a href="${input.itemUrl}" style="display:inline-block;background:#1a1a17;color:#f5f3ee;padding:12px 22px;text-decoration:none;font-weight:600">View the match</a>
            <p style="margin:22px 0 0;font-size:13px;line-height:1.6;color:#6f6b62">
              This is an automatic match, not a confirmation. You&rsquo;ll be asked a
              couple of ownership questions before anything is handed over.
            </p>
          </div>
        </div>`,
    });

    if (error) {
      console.error("[notify] Resend rejected the email", error);
      return { sent: false, reason: "send-failed" as const };
    }
    return { sent: true as const };
  } catch (err) {
    console.error("[notify] match email threw", err);
    return { sent: false, reason: "threw" as const };
  }
}

/**
 * Claim approved email — sent to BOTH parties after finder approves a claim.
 * Contact details are exchanged only after verification, never on raw match.
 */
export type ClaimApprovedEmailInput = {
  finderEmail: string;
  claimantEmail: string;
  itemTitle: string;
  finderName: string;
  finderPhone?: string;
  claimantName: string;
  claimantPhone?: string;
  itemUrl: string;
};

export async function sendClaimApprovedEmail(input: ClaimApprovedEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[notify] RESEND_API_KEY not set — skipping claim approved email");
    return { sent: false, reason: "no-api-key" as const };
  }

  const from = process.env.RESEND_FROM ?? "TrackIt Campus <onboarding@resend.dev>";
  const resend = new Resend(apiKey);

  const finderHtml = `
    <div style="font-family:ui-sans-serif,system-ui,sans-serif;color:#1a1a17;background:#f5f3ee;padding:32px">
      <div style="max-width:520px;margin:0 auto;background:#faf9f6;border:1px solid #e2e2e2;padding:28px">
        <p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#6f6b62">TrackIt Campus</p>
        <h1 style="margin:0 0 16px;font-size:22px;font-weight:600">Claim approved</h1>
        <p style="margin:0 0 20px;line-height:1.6;color:#3d3a33">
          You approved the claim for <strong>${escapeHtml(input.itemTitle)}</strong>.
          Here are the claimant's contact details:
        </p>
        <table style="width:100%;border-collapse:collapse;margin:0 0 20px">
          <tr><td style="padding:6px 0;color:#6f6b62">Name</td><td style="padding:6px 0;font-weight:600">${escapeHtml(input.claimantName)}</td></tr>
          ${input.claimantPhone ? `<tr><td style="padding:6px 0;color:#6f6b62">Phone</td><td style="padding:6px 0;font-weight:600">${escapeHtml(input.claimantPhone)}</td></tr>` : ""}
        </table>
        <p style="margin:0 0 16px;line-height:1.6;color:#3d3a33">
          Please arrange a handover with them. Once complete, mark it on the item page.
        </p>
        <a href="${input.itemUrl}" style="display:inline-block;background:#1a1a17;color:#f5f3ee;padding:12px 22px;text-decoration:none;font-weight:600">View item</a>
      </div>
    </div>`;
  const finderText = `Claim approved for "${input.itemTitle}".\n\nClaimant: ${input.claimantName}${input.claimantPhone ? `\nPhone: ${input.claimantPhone}` : ""}\n\nArrange a handover and mark it complete on the item page.\nView item: ${input.itemUrl}`;

  const claimantHtml = `
    <div style="font-family:ui-sans-serif,system-ui,sans-serif;color:#1a1a17;background:#f5f3ee;padding:32px">
      <div style="max-width:520px;margin:0 auto;background:#faf9f6;border:1px solid #e2e2e2;padding:28px">
        <p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#6f6b62">TrackIt Campus</p>
        <h1 style="margin:0 0 16px;font-size:22px;font-weight:600">Your claim was approved</h1>
        <p style="margin:0 0 20px;line-height:1.6;color:#3d3a33">
          Your claim for <strong>${escapeHtml(input.itemTitle)}</strong> was approved.
          Here are the finder's contact details:
        </p>
        <table style="width:100%;border-collapse:collapse;margin:0 0 20px">
          <tr><td style="padding:6px 0;color:#6f6b62">Name</td><td style="padding:6px 0;font-weight:600">${escapeHtml(input.finderName)}</td></tr>
          ${input.finderPhone ? `<tr><td style="padding:6px 0;color:#6f6b62">Phone</td><td style="padding:6px 0;font-weight:600">${escapeHtml(input.finderPhone)}</td></tr>` : ""}
        </table>
        <p style="margin:0 0 16px;line-height:1.6;color:#3d3a33">
          Please arrange a handover with them. Once complete, mark it on the item page.
        </p>
        <a href="${input.itemUrl}" style="display:inline-block;background:#1a1a17;color:#f5f3ee;padding:12px 22px;text-decoration:none;font-weight:600">View item</a>
      </div>
    </div>`;
  const claimantText = `Your claim for "${input.itemTitle}" was approved.\n\nFinder: ${input.finderName}${input.finderPhone ? `\nPhone: ${input.finderPhone}` : ""}\n\nArrange a handover and mark it complete on the item page.\nView item: ${input.itemUrl}`;

  try {
    await Promise.all([
      resend.emails.send({
        from,
        to: input.finderEmail,
        subject: `Claim approved: ${input.itemTitle}`,
        text: finderText,
        html: finderHtml,
      }),
      resend.emails.send({
        from,
        to: input.claimantEmail,
        subject: `Your claim was approved: ${input.itemTitle}`,
        text: claimantText,
        html: claimantHtml,
      }),
    ]);
    return { sent: true as const };
  } catch (err) {
    console.error("[notify] claim approved email threw", err);
    return { sent: false, reason: "threw" as const };
  }
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
