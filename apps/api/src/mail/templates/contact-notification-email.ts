import { APP_NAME } from '@brainstormer/shared';

interface Email {
  subject: string;
  html: string;
  text: string;
}

interface ContactNotificationInput {
  name: string;
  email: string;
  category: string;
  message: string;
}

/**
 * Escapes text for safe interpolation into an HTML email body.
 * @param value Untrusted text.
 * @returns The text with HTML-significant characters replaced by entities.
 */
function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Builds the internal notification email sent whenever a new contact message comes in.
 * @param input The submitted contact message.
 * @returns Subject, HTML body and plain-text fallback.
 */
export function contactNotificationEmail(input: ContactNotificationInput): Email {
  const { name, email, category, message } = input;

  return {
    subject: `New ${APP_NAME} contact message: ${category}`,
    text: `${name} <${email}> (${category}):\n\n${message}`,
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px;background:#09090b;color:#fafafa;font-family:ui-sans-serif,system-ui,sans-serif">
    <div style="max-width:480px;margin:0 auto">
      <p style="margin:0 0 24px;font-size:18px;font-weight:600">New contact message</p>
      <p style="margin:0 0 4px;color:#a1a1aa;font-size:13px">From</p>
      <p style="margin:0 0 16px;font-size:14px">${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>
      <p style="margin:0 0 4px;color:#a1a1aa;font-size:13px">Category</p>
      <p style="margin:0 0 16px;font-size:14px">${escapeHtml(category)}</p>
      <p style="margin:0 0 4px;color:#a1a1aa;font-size:13px">Message</p>
      <p style="margin:0;font-size:14px;white-space:pre-wrap">${escapeHtml(message)}</p>
    </div>
  </body>
</html>`,
  };
}
