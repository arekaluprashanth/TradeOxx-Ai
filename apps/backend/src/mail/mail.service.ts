import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class MailService implements OnModuleInit {
  private resend: Resend;
  private readonly logger = new Logger(MailService.name);

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      this.logger.warn('RESEND_API_KEY is not set. Email delivery will fail.');
    }
    this.resend = new Resend(apiKey);
  }

  async onModuleInit() {
    if (!process.env.RESEND_API_KEY) {
      this.logger.warn(
        'RESEND_API_KEY is missing. Skipping Resend connection verification.',
      );
      return;
    }
    try {
      this.logger.log(
        'Resend email service initialized. Ready to send emails.',
      );
    } catch (error) {
      this.logger.error(
        'Resend initialization failed. Check RESEND_API_KEY.',
        error,
      );
    }
  }

  async sendVerificationEmail(to: string, token: string) {
    const from =
      process.env.MAIL_FROM || '"TradeOxx AI" <onboarding@resend.dev>';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    this.logger.log(`Sending verification email to ${to}`);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Verify your TradeOxx AI account</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0a1024; color: #ffffff;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td align="center" style="padding: 40px 20px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width: 600px; background-color: #111827; border-radius: 16px; overflow: hidden; border: 1px solid #1f2937;">
                  <tr>
                    <td align="center" style="padding: 40px 32px; background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);">
                      <h1 style="margin: 0; font-size: 28px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">TradeOxx <span style="color: #a855f7;">AI</span></h1>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding: 32px;">
                      <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #ffffff;">Verify your email address</h2>
                      <p style="margin: 0 0 32px 0; font-size: 14px; color: #9ca3af; line-height: 1.6;">
                        You're one step away from accessing your TradeOxx AI dashboard. Use the verification code below to confirm your email address.
                      </p>
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                        <tr>
                          <td align="center" style="background-color: #3b82f6; border-radius: 8px; padding: 16px 32px;">
                            <span style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #ffffff; font-family: 'Courier New', monospace;">${token}</span>
                          </td>
                        </tr>
                      </table>
                      <p style="margin: 24px 0 0 0; font-size: 13px; color: #6b7280; line-height: 1.5;">
                        This code expires in <strong>15 minutes</strong>. If you didn't request this code, you can safely ignore this email.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding: 24px 32px; border-top: 1px solid #1f2937;">
                      <p style="margin: 0; font-size: 12px; color: #6b7280;">
                        © ${new Date().getFullYear()} TradeOxx AI. All rights reserved.<br/>
                        Need help? Contact us at support@tradeoxx.ai
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    const text = `Your TradeOxx AI verification code is: ${token}. This code expires in 15 minutes.`;

    try {
      const response = await this.resend.emails.send({
        from,
        to,
        subject: 'Verify your TradeOxx AI account',
        html,
        text,
      });

      this.logger.log(
        `Verification email successfully sent to ${to} (Resend ID: ${response.data?.id})`,
      );
      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Error sending verification email to ${to}:`,
        error?.message || error,
      );
      throw new Error(`Failed to send verification email to ${to}`);
    }
  }

  async sendPasswordResetEmail(to: string, token: string) {
    const from =
      process.env.MAIL_FROM || '"TradeOxx AI" <onboarding@resend.dev>';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    this.logger.log(`Sending password reset email to ${to}`);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Reset your TradeOxx AI password</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0a1024; color: #ffffff;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
            <tr>
              <td align="center" style="padding: 40px 20px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width: 600px; background-color: #111827; border-radius: 16px; overflow: hidden; border: 1px solid #1f2937;">
                  <tr>
                    <td align="center" style="padding: 40px 32px; background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);">
                      <h1 style="margin: 0; font-size: 28px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">TradeOxx <span style="color: #a855f7;">AI</span></h1>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding: 32px;">
                      <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #ffffff;">Reset your password</h2>
                      <p style="margin: 0 0 32px 0; font-size: 14px; color: #9ca3af; line-height: 1.6;">
                        We received a request to reset your password for your TradeOxx AI account. Use the verification code below to set a new password.
                      </p>
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                        <tr>
                          <td align="center" style="background-color: #3b82f6; border-radius: 8px; padding: 16px 32px;">
                            <span style="display: inline-block; font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #ffffff; font-family: 'Courier New', monospace;">${token}</span>
                          </td>
                        </tr>
                      </table>
                      <p style="margin: 24px 0 0 0; font-size: 13px; color: #6b7280; line-height: 1.5;">
                        This code expires in <strong>15 minutes</strong>. If you didn't request this password reset, you can safely ignore this email.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding: 24px 32px; border-top: 1px solid #1f2937;">
                      <p style="margin: 0; font-size: 12px; color: #6b7280;">
                        © ${new Date().getFullYear()} TradeOxx AI. All rights reserved.<br/>
                        Need help? Contact us at support@tradeoxx.ai
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    const text = `Your TradeOxx AI password reset code is: ${token}. This code expires in 15 minutes.`;

    try {
      const response = await this.resend.emails.send({
        from,
        to,
        subject: 'Reset your TradeOxx AI password',
        html,
        text,
      });

      this.logger.log(
        `Password reset email successfully sent to ${to} (Resend ID: ${response.data?.id})`,
      );
      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Error sending password reset email to ${to}:`,
        error?.message || error,
      );
      throw new Error(`Failed to send password reset email to ${to}`);
    }
  }
}
