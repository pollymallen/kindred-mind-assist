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
    const tokenRecord: any = tokenDb.findByUserAndProvider(userId, 'google_gmail');
    if (!tokenRecord) {
      throw new Error('Gmail not connected. Please connect Gmail in Settings.');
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
        tokenDb.upsert(userId, 'google_gmail', {
          provider_user_id: tokenRecord.provider_user_id,
          access_token: tokens.access_token,
          refresh_token: tokens.refresh_token || tokenRecord.refresh_token,
          expiry_date: tokens.expiry_date ?? undefined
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

  // Get user labels
  async getLabels(userId: number) {
    await this.setCredentials(userId);
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    const response = await gmail.users.labels.list({
      userId: 'me'
    });

    return response.data.labels || [];
  }

  // Create label
  async createLabel(userId: number, labelName: string) {
    await this.setCredentials(userId);
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    const response = await gmail.users.labels.create({
      userId: 'me',
      requestBody: {
        name: labelName,
        labelListVisibility: 'labelShow',
        messageListVisibility: 'show'
      }
    });

    return response.data;
  }

  // Apply labels to email
  async applyLabels(userId: number, messageId: string, labelIds: string[], removeFromInbox = false) {
    await this.setCredentials(userId);
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    const removeLabelIds = removeFromInbox ? ['INBOX', 'UNREAD'] : ['UNREAD'];

    await gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: {
        addLabelIds: labelIds,
        removeLabelIds
      }
    });
  }

  // Forward email
  async forwardEmail(userId: number, messageId: string, to: string[], note?: string) {
    await this.setCredentials(userId);
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    // Get original message
    const msg = await gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full'
    });

    const headers = msg.data.payload?.headers || [];
    const getHeader = (name: string) =>
      headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || '';

    const originalSubject = getHeader('subject');
    const originalFrom = getHeader('from');
    const originalBody = msg.data.snippet || '';

    // Create forwarded email
    const forwardedBody = note
      ? `${note}\n\n---------- Forwarded message ---------\nFrom: ${originalFrom}\nSubject: ${originalSubject}\n\n${originalBody}`
      : `---------- Forwarded message ---------\nFrom: ${originalFrom}\nSubject: ${originalSubject}\n\n${originalBody}`;

    // Send to each recipient
    const results = await Promise.all(
      to.map((recipient) =>
        this.sendEmail(userId, recipient, `Fwd: ${originalSubject}`, forwardedBody)
      )
    );

    // Mark original as read
    await this.markAsRead(userId, messageId);

    return results;
  }

  // Skip email (mark as read, leave in inbox)
  async skipEmail(userId: number, messageId: string) {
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
