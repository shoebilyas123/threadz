import { APP_NAME } from '@brainstormer/shared';
import { OTP_TTL_SECONDS } from '../../auth/auth.constants.js';

interface Email {
  subject: string;
  html: string;
  text: string;
}

/**
 * Builds the sign-in code email.
 * @param code The one-time code to show.
 * @param webOrigin Public base URL the logo image is served from.
 * @returns Subject, HTML body and plain-text fallback.
 */
export function otpEmail(code: string, webOrigin: string): Email {
  const minutes = Math.round(OTP_TTL_SECONDS / 60);

  return {
    subject: `${code} is your ${APP_NAME} code`,
    text: `Your ${APP_NAME} sign-in code is ${code}. It expires in ${minutes} minutes. If you did not ask for it, ignore this email.`,
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px;background:#09090b;color:#fafafa;font-family:ui-sans-serif,system-ui,sans-serif">
    <div style="max-width:420px;margin:0 auto">
      <img src="${webOrigin}/logo-256.png" alt="${APP_NAME}" width="64" height="64" style="display:block;margin:0 0 16px" />
      <p style="margin:0 0 24px;font-size:18px;font-weight:600">${APP_NAME}</p>
      <p style="margin:0 0 16px;color:#a1a1aa;font-size:14px">Your sign-in code:</p>
      <p style="margin:0 0 16px;font-size:32px;font-weight:700;letter-spacing:8px;color:#a78bfa">${code}</p>
      <p style="margin:0;color:#a1a1aa;font-size:13px">
        It expires in ${minutes} minutes. If you did not ask for it, ignore this email.
      </p>
    </div>
  </body>
</html>`,
  };
}
