import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let cachedTransporter = null;

const escapeHtml = (value) =>
  String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const getTransporter = () => {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.password,
    },
  });

  return cachedTransporter;
};

export const sendPasswordResetEmail = async ({ to, fullName, resetUrl }) => {
  const safeName = escapeHtml(fullName || 'Student');
  const expiryMinutes = env.passwordResetExpiryMinutes;

  if (!env.smtp.configured) {
    if (env.isProduction) {
      console.warn(
        '[CampusConnect] SMTP is not configured in production; password reset email was not sent.',
      );
      return { delivered: false, mode: 'unconfigured' };
    }

    if (!env.isTest) {
      console.log(
        `[CampusConnect][DEV ONLY] Password reset link generated (${expiryMinutes} min expiry): ${resetUrl}`,
      );
    }
    return { delivered: false, mode: 'dev-log' };
  }

  const transporter = getTransporter();
  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject: 'Reset your CampusConnect password',
    text: [
      `Hi ${fullName || 'there'},`,
      '',
      'We received a request to reset your CampusConnect password.',
      `Use the link below within ${expiryMinutes} minutes to set a new password:`,
      resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.',
    ].join('\n'),
    html: `
      <div style="font-family: Inter, system-ui, sans-serif; color: #0f172a; line-height: 1.6; max-width: 560px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #312e81; margin-bottom: 12px;">Reset your CampusConnect password</h2>
        <p>Hi ${safeName},</p>
        <p>We received a request to reset your CampusConnect account password. Click the button below within <strong>${expiryMinutes} minutes</strong> to choose a new password.</p>
        <p style="margin: 24px 0;">
          <a href="${escapeHtml(resetUrl)}" style="display: inline-block; background: #4f46e5; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 10px; font-weight: 600;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #475569;">If you did not request a password reset, you can safely ignore this email. Your existing password remains unchanged.</p>
      </div>
    `,
  });

  return { delivered: true, mode: 'smtp' };
};
