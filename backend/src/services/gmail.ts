import { google } from 'googleapis';
import { tokenDb } from '../config/database.js';

export class GmailService {
  private oauth2Client;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
  }

  // Set credentials from stored tokens
  private async setCredentials(userId: number) {
    const tokenRecord: any = tokenDb.findByUserId(userId);
    if (!tokenRecord) {
      throw new Error('No OAuth tokens found for user');
    }

    this.oauth2Client.setCredentials({
      access_token: tokenRecord.access_token,
      refresh_token: tokenRecord.refresh_token,
      token_type: tokenRecord.token_type,
      expiry_date: tokenRecord.expiry_date
    });

    // Handle token refresh
    this.oauth2Client.on('tokens', (tokens) => {
      if (tokens.access_token) {
        tokenDb.upsert(userId, {
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || tokenRecord.refresh_token,
          expiry_date: tokens.expiry_date
        });
      }
    });
  }

  // Fetch unread emails
  async getUnreadEmails(userId: number, maxResults = 10) {
    await this.setCredentials(userId);
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    const response = await gmail.users.messages.list({
      userId: 'me',
      q: 'is:unread in:inbox',
      maxResults
    });

    const messages = response.data.messages || [];

    // Fetch full message details
    const emails = await Promise.all(
      messages.map(async (message) => {
        const msg = await gmail.users.messages.get({
          userId: 'me',
          id: message.id!,
          format: 'full'
        });

        const headers = msg.data.payload?.headers || [];
        const getHeader = (name: string) =>
          headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || '';

        return {
          id: msg.data.id,
          threadId: msg.data.threadId,
          from: getHeader('from'),
          to: getHeader('to'),
          subject: getHeader('subject'),
          date: getHeader('date'),
          snippet: msg.data.snippet,
          internalDate: msg.data.internalDate
        };
      })
    );

    return emails;
  }

  // Send email
  async sendEmail(userId: number, to: string, subject: string, body: string, threadId?: string) {
    await this.setCredentials(userId);
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    // Create email in RFC 2822 format
    const email = [
      `To: ${to}`,
      `Subject: ${subject}`,
      'Content-Type: text/plain; charset=utf-8',
      '',
      body
    ].join('\n');

    const encodedEmail = Buffer.from(email)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const response = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: encodedEmail,
        threadId
      }
    });

    return response.data;
  }

  // Mark email as read
  async markAsRead(userId: number, messageId: string) {
    await this.setCredentials(userId);
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: {
        removeLabelIds: ['UNREAD']
      }
    });
  }
}

export const gmailService = new GmailService();
