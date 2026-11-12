import { APP_NAME } from '@brainstormer/shared';

interface Email {
  subject: string;
  html: string;
  text: string;
}

/**
 * Builds the contact-message acknowledgement email.
 * @param webOrigin Public base URL the logo image is served from.
 * @returns Subject, HTML body and plain-text fallback.
 */
export function contactConfirmationEmail(webOrigin: string): Email {
  return {
    subject: `We got your message — ${APP_NAME}`,
    text: `Thanks for reaching out to ${APP_NAME}. We've received your message and will get back to you by email soon.`,
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px;background:#09090b;color:#fafafa;font-family:ui-sans-serif,system-ui,sans-serif">
    <div style="max-width:420px;margin:0 auto">
      <img src="${webOrigin}/logo-256.png" alt="${APP_NAME}" width="64" height="64" style="display:block;margin:0 0 16px" />
      <p style="margin:0 0 24px;font-size:18px;font-weight:600">${APP_NAME}</p>
      <p style="margin:0 0 16px;color:#a1a1aa;font-size:14px">We got your message.</p>
      <p style="margin:0;color:#a1a1aa;font-size:13px">
        Thanks for reaching out to ${APP_NAME}. We'll get back to you by email soon.
      </p>
    </div>
  </body>
</html>`,
  };
}
