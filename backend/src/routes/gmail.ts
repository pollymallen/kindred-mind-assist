import { Router } from 'express';
import { gmailService } from '../services/gmail.js';

const router = Router();

// Middleware to check authentication
const requireAuth = (req: any, res: any, next: any) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
};

// Get unread emails
router.get('/emails/unread', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const maxResults = parseInt(req.query.maxResults as string) || 10;

    const emails = await gmailService.getUnreadEmails(userId, maxResults);
    res.json({ emails });
  } catch (error: any) {
    console.error('Error fetching emails:', error);
    res.status(500).json({ error: error.message });
  }
});

// Send email
router.post('/emails/send', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { to, subject, body, threadId } = req.body;

    if (!to || !subject || !body) {
      return res.status(400).json({ error: 'Missing required fields: to, subject, body' });
    }

    const result = await gmailService.sendEmail(userId, to, subject, body, threadId);
    res.json({ success: true, messageId: result.id });
  } catch (error: any) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: error.message });
  }
});

// Mark email as read
router.post('/emails/:messageId/read', requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any).id;
    const { messageId } = req.params;

    await gmailService.markAsRead(userId, messageId);
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error marking email as read:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
