import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as sgMail from '@sendgrid/mail';
import * as nodemailer from 'nodemailer';

export interface EmailCredentials {
  email: string;
  password: string;
  fullName: string;
  frontendUrl?: string;
}

export interface ContactFormData {
  fullName: string;
  email: string;
  phone?: string;
  message: string;
}

type EmailProvider = 'sendgrid' | 'mailtrap' | 'brevo';

const LANDING_CONTACT_TO_EMAIL = 'hammad.ahmed@shispare.com';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private emailProvider: EmailProvider = 'mailtrap'; // Default to mailtrap for testing
  private transporter: nodemailer.Transporter | null = null;

  constructor(private configService: ConfigService) {
    this.initializeEmailService();
  }

  private initializeEmailService() {
    // Check which email provider to use
    const provider =
      this.configService.get<string>('EMAIL_PROVIDER') || 'mailtrap';
    this.emailProvider = provider as EmailProvider;

    this.logger.log(
      `Initializing email service with provider: ${this.emailProvider}`,
    );

    if (this.emailProvider === 'sendgrid') {
      this.initializeSendGrid();
    } else if (this.emailProvider === 'brevo') {
      this.initializeBrevo();
    } else if (this.emailProvider === 'mailtrap') {
      this.initializeMailtrap();
    }
  }

  private initializeSendGrid() {
    const apiKey = this.configService.get<string>('SENDGRID_API_KEY');
    if (!apiKey) {
      this.logger.warn('SENDGRID_API_KEY not found in environment variables');
      return;
    }

    this.logger.log('Initializing SendGrid with API key...');

    sgMail.setApiKey(apiKey);
    this.logger.log('SendGrid initialized successfully');
  }

  private initializeBrevo() {
    const host =
      this.configService.get<string>('BREVO_HOST') || 'smtp-relay.brevo.com';
    const port = this.configService.get<number>('BREVO_PORT') || 587;
    const username = this.configService.get<string>('BREVO_USERNAME');
    const password = this.configService.get<string>('BREVO_PASSWORD');

    if (!username || !password) {
      this.logger.warn(
        'BREVO_USERNAME or BREVO_PASSWORD not found in environment variables',
      );
      return;
    }

    this.logger.log('Initializing Brevo...');

    this.transporter = nodemailer.createTransport({
      host: host,
      port: port,
      secure: false, // true for 465, false for other ports
      auth: {
        user: username,
        pass: password,
      },
    });

    this.logger.log('Brevo initialized successfully');
  }

  private initializeMailtrap() {
    const host =
      this.configService.get<string>('MAILTRAP_HOST') ||
      'sandbox.smtp.mailtrap.io';
    const port = this.configService.get<number>('MAILTRAP_PORT') || 2525;
    const username =
      this.configService.get<string>('MAILTRAP_USERNAME') || '9fe917cf1a661d';
    const password =
      this.configService.get<string>('MAILTRAP_PASSWORD') || '8aa9d3ce76ba0e';

    this.logger.log('Initializing Mailtrap...');

    this.transporter = nodemailer.createTransport({
      host: host,
      port: port,
      secure: false, // true for 465, false for other ports
      auth: {
        user: username,
        pass: password,
      },
    });

    this.logger.log('Mailtrap initialized successfully');
  }

  /**
   * Send user credentials email. Uses same SMTP as RRI landing (request-code) when
   * RRI_EMAIL_ADDRESS and RRI_EMAIL_PASSWORD are set, so emails are actually delivered.
   * Falls back to default provider (SendGrid/Brevo/Mailtrap) if RRI SMTP is not configured.
   */
  async sendUserCredentials(credentials: EmailCredentials): Promise<boolean> {
    try {
      this.logger.log(`Starting email send process for: ${credentials.email}`);

      const fromEmail = this.configService.get<string>('RRI_EMAIL_ADDRESS');
      const password = this.configService.get<string>('RRI_EMAIL_PASSWORD');
      if (fromEmail && password) {
        return await this.sendUserCredentialsViaRriSmtp(credentials, fromEmail);
      }

      if (this.emailProvider === 'sendgrid') {
        return await this.sendViaSendGrid(credentials);
      } else if (this.emailProvider === 'brevo') {
        return await this.sendViaBrevo(credentials);
      } else if (this.emailProvider === 'mailtrap') {
        return await this.sendViaMailtrap(credentials);
      } else {
        this.logger.error(`Unknown email provider: ${this.emailProvider}`);
        return false;
      }
    } catch (error) {
      this.logger.error(`Failed to send email to ${credentials.email}:`, error);
      return false;
    }
  }

  /**
   * Send credentials email using the same SMTP config as RRI landing (request-code).
   * Uses RRI_EMAIL_ADDRESS, RRI_EMAIL_PASSWORD, RRI_SMTP_HOST, RRI_SMTP_PORT.
   */
  private async sendUserCredentialsViaRriSmtp(
    credentials: EmailCredentials,
    fromEmail: string,
  ): Promise<boolean> {
    try {
      const smtpHost =
        this.configService.get<string>('RRI_SMTP_HOST') || 'smtp.gmail.com';
      const smtpPort =
        this.configService.get<number>('RRI_SMTP_PORT') || 587;
      const password = this.configService.get<string>('RRI_EMAIL_PASSWORD');
      if (!password) {
        this.logger.warn('RRI_EMAIL_PASSWORD not set, cannot send via RRI SMTP');
        return false;
      }
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: false,
        auth: { user: fromEmail, pass: password },
        tls: { rejectUnauthorized: false },
      });
      const subject = 'Welcome to Stellar Learn - Your Account Credentials';
      const html = this.generateCredentialsEmail(credentials);
      const mailOptions = {
        from: `"Stellar Learn" <${fromEmail}>`,
        to: credentials.email,
        subject,
        html,
      };
      this.logger.log(
        `Sending credentials email to ${credentials.email} via RRI SMTP (${smtpHost}:${smtpPort})`,
      );
      const info = await transporter.sendMail(mailOptions);
      this.logger.log(
        `Credentials email sent to ${credentials.email}, Message ID: ${info.messageId}`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to send credentials email via RRI SMTP: ${error?.message}`,
        error?.stack,
      );
      return false;
    }
  }

  private async sendViaSendGrid(
    credentials: EmailCredentials,
  ): Promise<boolean> {
    try {
      const fromEmail =
        this.configService.get<string>('SENDGRID_FROM_EMAIL') ||
        'noreply@yourcompany.com';
      this.logger.log(`Using from email: ${fromEmail}`);

      const msg = {
        to: credentials.email,
        from: `"Stellar LMS" <${fromEmail}>`,
        subject: 'Welcome to Stellar Learn - Your Account Credentials',
        html: this.generateCredentialsEmail(credentials),
      };

      this.logger.log(`Sending email via SendGrid to: ${credentials.email}`);
      const response = await sgMail.send(msg);
      this.logger.log(
        `Email sent successfully to ${credentials.email}: ${response[0].statusCode}`,
      );
      return true;
    } catch (error) {
      this.logger.error(`SendGrid email failed:`, error);
      if (error.response) {
        this.logger.error('SendGrid error details:', error.response.body);
      }
      return false;
    }
  }

  private async sendViaBrevo(credentials: EmailCredentials): Promise<boolean> {
    try {
      if (!this.transporter) {
        this.logger.error('Brevo transporter not initialized');
        return false;
      }

      const fromEmail =
        this.configService.get<string>('BREVO_FROM_EMAIL') ||
        'noreply@yourcompany.com';
      this.logger.log(`Using from email: ${fromEmail}`);

      const mailOptions = {
        from: `"Stellar LMS" <${fromEmail}>`,
        to: credentials.email,
        subject: 'Welcome to Stellar Learn - Your Account Credentials',
        html: this.generateCredentialsEmail(credentials),
      };

      this.logger.log(`Sending email via Brevo to: ${credentials.email}`);
      const info = await this.transporter.sendMail(mailOptions);
      this.logger.log(`Email sent successfully to ${credentials.email}`);
      this.logger.log(`Message ID: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error(`Brevo email failed:`, error);
      return false;
    }
  }

  private async sendViaMailtrap(
    credentials: EmailCredentials,
  ): Promise<boolean> {
    try {
      if (!this.transporter) {
        this.logger.error('Mailtrap transporter not initialized');
        return false;
      }

      const fromEmail =
        this.configService.get<string>('MAILTRAP_FROM_EMAIL') ||
        'noreply@yourcompany.com';
      this.logger.log(`Using from email: ${fromEmail}`);

      const mailOptions = {
        from: `"Stellar LMS" <${fromEmail}>`,
        to: credentials.email,
        subject: 'Welcome to Stellar Learn - Your Account Credentials',
        html: this.generateCredentialsEmail(credentials),
      };

      this.logger.log(`Sending email via Mailtrap to: ${credentials.email}`);
      const info = await this.transporter.sendMail(mailOptions);
      this.logger.log(`Email sent successfully to ${credentials.email}`);
      this.logger.log(`Message ID: ${info.messageId}`);
      this.logger.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
      return true;
    } catch (error) {
      this.logger.error(`Mailtrap email failed:`, error);
      return false;
    }
  }

  private generateCredentialsEmail(credentials: EmailCredentials): string {
    return `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>Welcome to Our Stellar Learn</title>
                <style>
                    body { 
                        font-family: Arial, sans-serif; 
                        line-height: 1.6; 
                        color: #333; 
                        margin: 0; 
                        padding: 0; 
                        background-color: #f4f4f4;
                    }
                    .container { 
                        max-width: 600px; 
                        margin: 20px auto; 
                        background-color: #ffffff;
                        border-radius: 8px;
                        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                        overflow: hidden;
                    }
                    .header { 
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 30px 20px; 
                        text-align: center; 
                    }
                    .header h1 {
                        margin: 0;
                        font-size: 28px;
                        font-weight: 300;
                    }
                    .content { 
                        padding: 30px 20px; 
                    }
                    .credentials { 
                        background-color: #f8f9fa; 
                        padding: 20px; 
                        border-radius: 8px; 
                        margin: 20px 0;
                        border-left: 4px solid #667eea;
                    }
                    .credentials h3 {
                        margin-top: 0;
                        color: #667eea;
                    }
                    .warning { 
                        background-color: #fff3cd; 
                        border: 1px solid #ffeaa7; 
                        padding: 15px; 
                        border-radius: 8px; 
                        margin: 20px 0;
                        border-left: 4px solid #ffc107;
                    }
                    .warning h4 {
                        margin-top: 0;
                        color: #856404;
                    }
                    .footer { 
                        text-align: center; 
                        padding: 20px; 
                        color: #6c757d; 
                        font-size: 14px;
                        background-color: #f8f9fa;
                        border-top: 1px solid #e9ecef;
                    }
                    .btn {
                        display: inline-block;
                        background-color: #667eea;
                        color: white;
                        padding: 12px 24px;
                        text-decoration: none;
                        border-radius: 6px;
                        margin: 10px 0;
                        font-weight: bold;
                    }
                    .btn:hover {
                        background-color: #5a6fd8;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🎉 Welcome to Stellar Learn!</h1>
                    </div>
                    
                    <div class="content">
                        <p>Hello <strong>${credentials.fullName}</strong>,</p>
                        
                        <p>Welcome to Stellar LMS! Your account has been successfully created and you're now ready to start your learning journey.</p>
                    </div>
                </div>
            </body>
            </html>
        `;
  }

  async testConnection(): Promise<boolean> {
    try {
      this.logger.log(
        `Testing connection with provider: ${this.emailProvider}`,
      );

      if (this.emailProvider === 'sendgrid') {
        return await this.testSendGridConnection();
      } else if (this.emailProvider === 'brevo') {
        return await this.testBrevoConnection();
      } else if (this.emailProvider === 'mailtrap') {
        return await this.testMailtrapConnection();
      } else {
        this.logger.error(`Unknown email provider: ${this.emailProvider}`);
        return false;
      }
    } catch (error) {
      this.logger.error('Email connection test failed:', error);
      return false;
    }
  }

  private async testSendGridConnection(): Promise<boolean> {
    try {
      const apiKey = this.configService.get<string>('SENDGRID_API_KEY');
      if (!apiKey) {
        this.logger.error('SENDGRID_API_KEY not configured');
        return false;
      }

      const testMsg = {
        to: 'test@example.com',
        from: `"Stellar LMS" <${this.configService.get<string>('SENDGRID_FROM_EMAIL') || 'noreply@yourcompany.com'}>`,
        subject: 'Test Email',
        text: 'This is a test email to verify SendGrid connection.',
      };

      await sgMail.send(testMsg);
      this.logger.log('SendGrid connection verified successfully');
      return true;
    } catch (error) {
      this.logger.error('SendGrid connection test failed:', error);
      return false;
    }
  }

  private async testBrevoConnection(): Promise<boolean> {
    try {
      if (!this.transporter) {
        this.logger.error('Brevo transporter not initialized');
        return false;
      }

      const testMsg = {
        from: `"Stellar LMS" <${this.configService.get<string>('BREVO_FROM_EMAIL') || 'noreply@yourcompany.com'}>`,
        to: 'test@example.com',
        subject: 'Test Email',
        text: 'This is a test email to verify Brevo connection.',
      };

      const info = await this.transporter.sendMail(testMsg);
      this.logger.log('Brevo connection verified successfully');
      this.logger.log(`Test Message ID: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error('Brevo connection test failed:', error);
      return false;
    }
  }

  private async testMailtrapConnection(): Promise<boolean> {
    try {
      if (!this.transporter) {
        this.logger.error('Mailtrap transporter not initialized');
        return false;
      }

      const testMsg = {
        from: `"Stellar LMS" <${this.configService.get<string>('MAILTRAP_FROM_EMAIL') || 'noreply@yourcompany.com'}>`,
        to: 'test@example.com',
        subject: 'Test Email',
        text: 'This is a test email to verify Mailtrap connection.',
      };

      const info = await this.transporter.sendMail(testMsg);
      this.logger.log('Mailtrap connection verified successfully');
      this.logger.log(`Test Message ID: ${info.messageId}`);
      this.logger.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
      return true;
    } catch (error) {
      this.logger.error('Mailtrap connection test failed:', error);
      return false;
    }
  }

  getProvider(): EmailProvider {
    return this.emailProvider;
  }

  /**
   * Send landing page contact form submission to hammad.ahmed@shispare.com.
   * Uses the same SMTP as RRI landing (RRI_EMAIL_*, RRI_SMTP_*) so emails are actually delivered,
   * same as /api/rri-landing/request-code. Falls back to default provider if RRI SMTP is not configured.
   */
  async sendLandingContactForm(data: ContactFormData): Promise<boolean> {
    const subject = `Stellar-Learn: New contact from ${data.fullName}`;
    const html = this.generateContactFormEmail(data);
    const fromEmail = this.configService.get<string>('RRI_EMAIL_ADDRESS');
    const password = this.configService.get<string>('RRI_EMAIL_PASSWORD');
    if (fromEmail && password) {
      return this.sendLandingContactViaRriSmtp(
        LANDING_CONTACT_TO_EMAIL,
        subject,
        html,
        fromEmail,
      );
    }
    return this.sendCustomEmail(LANDING_CONTACT_TO_EMAIL, subject, html);
  }

  /**
   * Send email using the same SMTP config as RRI landing (request-code).
   * Uses RRI_EMAIL_ADDRESS, RRI_EMAIL_PASSWORD, RRI_SMTP_HOST, RRI_SMTP_PORT.
   */
  private async sendLandingContactViaRriSmtp(
    to: string,
    subject: string,
    htmlContent: string,
    fromEmail: string,
  ): Promise<boolean> {
    try {
      const smtpHost =
        this.configService.get<string>('RRI_SMTP_HOST') || 'smtp.gmail.com';
      const smtpPort =
        this.configService.get<number>('RRI_SMTP_PORT') || 587;
      const password = this.configService.get<string>('RRI_EMAIL_PASSWORD');
      if (!password) {
        this.logger.warn('RRI_EMAIL_PASSWORD not set, cannot send via RRI SMTP');
        return false;
      }
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: false,
        auth: { user: fromEmail, pass: password },
        tls: { rejectUnauthorized: false },
      });
      const mailOptions = {
        from: `"Stellar Learn" <${fromEmail}>`,
        to,
        subject,
        html: htmlContent,
      };
      this.logger.log(
        `Sending landing contact email to ${to} via RRI SMTP (${smtpHost}:${smtpPort})`,
      );
      const info = await transporter.sendMail(mailOptions);
      this.logger.log(`Landing contact email sent to ${to}, Message ID: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to send landing contact email via RRI SMTP: ${error?.message}`,
        error?.stack,
      );
      return false;
    }
  }

  private generateContactFormEmail(data: ContactFormData): string {
    const escaped = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const fullName = escaped(data.fullName);
    const email = escaped(data.email);
    const phone = data.phone ? escaped(data.phone) : '—';
    const message = escaped(data.message).replace(/\n/g, '<br>');
    return `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>New contact - Stellar Learn</title>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
                    .container { max-width: 600px; margin: 20px auto; background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden; }
                    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
                    .header h1 { margin: 0; font-size: 28px; font-weight: 300; }
                    .content { padding: 30px 20px; }
                    .field { background-color: #f8f9fa; padding: 16px; border-radius: 8px; margin: 12px 0; border-left: 4px solid #667eea; }
                    .field-label { font-weight: bold; color: #667eea; font-size: 12px; text-transform: uppercase; margin-bottom: 4px; }
                    .footer { text-align: center; padding: 20px; color: #6c757d; font-size: 14px; background-color: #f8f9fa; border-top: 1px solid #e9ecef; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>Let's Start A Conversation</h1>
                        <p style="margin: 8px 0 0 0; opacity: 0.9;">New inquiry from Stellar-Learn landing page</p>
                    </div>
                    <div class="content">
                        <div class="field">
                            <div class="field-label">Full Name</div>
                            <div>${fullName}</div>
                        </div>
                        <div class="field">
                            <div class="field-label">Email</div>
                            <div><a href="mailto:${email}">${email}</a></div>
                        </div>
                        <div class="field">
                            <div class="field-label">Phone</div>
                            <div>${phone}</div>
                        </div>
                        <div class="field">
                            <div class="field-label">Message</div>
                            <div>${message}</div>
                        </div>
                        <p style="color: #6c757d; font-size: 14px;">Submitted via Stellar-Learn contact form. The submitter accepted the Privacy Policy.</p>
                    </div>
                    <div class="footer">
                        <p>Stellar-Learn – Discuss your next best business move.</p>
                    </div>
                </div>
            </body>
            </html>
        `;
  }

  async sendCustomEmail(
    to: string,
    subject: string,
    htmlContent: string,
  ): Promise<boolean> {
    try {
      this.logger.log(`Starting custom email send process for: ${to}`);

      if (this.emailProvider === 'sendgrid') {
        return await this.sendCustomViaSendGrid(to, subject, htmlContent);
      } else if (this.emailProvider === 'brevo') {
        return await this.sendCustomViaBrevo(to, subject, htmlContent);
      } else if (this.emailProvider === 'mailtrap') {
        return await this.sendCustomViaMailtrap(to, subject, htmlContent);
      } else {
        this.logger.error(`Unknown email provider: ${this.emailProvider}`);
        return false;
      }
    } catch (error) {
      this.logger.error(`Failed to send custom email to ${to}:`, error);
      return false;
    }
  }

  private async sendCustomViaSendGrid(
    to: string,
    subject: string,
    htmlContent: string,
  ): Promise<boolean> {
    try {
      const fromEmail =
        this.configService.get<string>('SENDGRID_FROM_EMAIL') ||
        'noreply@yourcompany.com';
      this.logger.log(`Using from email: ${fromEmail}`);

      const msg = {
        to: to,
        from: `"Stellar LMS" <${fromEmail}>`,
        subject: subject,
        html: htmlContent,
      };

      this.logger.log(`Sending custom email via SendGrid to: ${to}`);
      const response = await sgMail.send(msg);
      this.logger.log(
        `Email sent successfully to ${to}: ${response[0].statusCode}`,
      );
      return true;
    } catch (error) {
      this.logger.error(`SendGrid custom email failed:`, error);
      if (error.response) {
        this.logger.error('SendGrid error details:', error.response.body);
      }
      return false;
    }
  }

  private async sendCustomViaBrevo(
    to: string,
    subject: string,
    htmlContent: string,
  ): Promise<boolean> {
    try {
      if (!this.transporter) {
        this.logger.error('Brevo transporter not initialized');
        return false;
      }

      const fromEmail =
        this.configService.get<string>('BREVO_FROM_EMAIL') ||
        'noreply@yourcompany.com';
      this.logger.log(`Using from email: ${fromEmail}`);

      const mailOptions = {
        from: `"Stellar LMS" <${fromEmail}>`,
        to: to,
        subject: subject,
        html: htmlContent,
      };

      this.logger.log(`Sending custom email via Brevo to: ${to}`);
      const info = await this.transporter.sendMail(mailOptions);
      this.logger.log(`Email sent successfully to ${to}`);
      this.logger.log(`Message ID: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error(`Brevo custom email failed:`, error);
      return false;
    }
  }

  private async sendCustomViaMailtrap(
    to: string,
    subject: string,
    htmlContent: string,
  ): Promise<boolean> {
    try {
      if (!this.transporter) {
        this.logger.error('Mailtrap transporter not initialized');
        return false;
      }

      const fromEmail =
        this.configService.get<string>('MAILTRAP_FROM_EMAIL') ||
        'noreply@yourcompany.com';
      this.logger.log(`Using from email: ${fromEmail}`);

      const mailOptions = {
        from: `"Stellar LMS" <${fromEmail}>`,
        to: to,
        subject: subject,
        html: htmlContent,
      };

      this.logger.log(`Sending custom email via Mailtrap to: ${to}`);
      const info = await this.transporter.sendMail(mailOptions);
      this.logger.log(`Email sent successfully to ${to}`);
      this.logger.log(`Message ID: ${info.messageId}`);
      this.logger.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
      return true;
    } catch (error) {
      this.logger.error(`Mailtrap custom email failed:`, error);
      return false;
    }
  }
}
