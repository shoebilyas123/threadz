import { APP_NAME } from '@brainstormer/shared';

interface Email {
  subject: string;
  html: string;
  text: string;
}

/**
 * Builds the waitlist acknowledgement email.
 * @param webOrigin Public base URL the logo image is served from.
 * @returns Subject, HTML body and plain-text fallback.
 */
export function waitlistEmail(webOrigin: string): Email {
  return {
    subject: `You're on the ${APP_NAME} waitlist`,
    text: `Thanks for signing up for ${APP_NAME}. We'll email you the moment it's ready to try.`,
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px;background:#09090b;color:#fafafa;font-family:ui-sans-serif,system-ui,sans-serif">
    <div style="max-width:420px;margin:0 auto">
      <img src="${webOrigin}/logo-256.png" alt="${APP_NAME}" width="64" height="64" style="display:block;margin:0 0 16px" />
      <p style="margin:0 0 24px;font-size:18px;font-weight:600">${APP_NAME}</p>
      <p style="margin:0 0 16px;color:#a1a1aa;font-size:14px">You're on the waitlist.</p>
      <p style="margin:0;color:#a1a1aa;font-size:13px">
        Thanks for your interest in ${APP_NAME}. We'll email you the moment it's ready to try.
      </p>
    </div>
  </body>
</html>`,
  };
}
