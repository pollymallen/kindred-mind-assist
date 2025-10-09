import { Router } from 'express';
import { classifyEmail, generateDraft, suggestAction } from '../services/ai.js';
import { auditLogDb, patternDb } from '../config/database.js';
import { actionExecutor } from '../services/actionExecutor.js';
import { gmailService } from '../services/gmail.js';

const router = Router();

// Middleware to check authentication
const requireAuth = (req: any, res: any, next: any) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
};

// Classify email
router.post('/classify-email', async (req, res) => {
  try {
    const { from, subject, snippet } = req.body;

    if (!from || !subject) {
      return res.status(400).json({ error: 'Missing required fields: from, subject' });
    }

    // Use empty string if snippet is missing
    const emailSnippet = snippet || '';

    const classification = await classifyEmail({ from, subject, snippet: emailSnippet });
    res.json(classification);
  } catch (error: any) {
    console.error('Error classifying email:', error);
    res.status(500).json({ error: error.message });
  }
});

// Generate email draft
router.post('/generate-draft', async (req, res) => {
  try {
    const { from, subject, snippet, tone } = req.body;

    console.log('Generate draft request:', { from, subject: subject?.substring(0, 50), tone });

    if (!from || !subject) {
      console.error('Missing fields:', { from: !!from, subject: !!subject });
      return res.status(400).json({ error: 'Missing required fields: from, subject' });
    }

    // Use empty string if snippet is missing
    const emailSnippet = snippet || '';

    const draft = await generateDraft({ from, subject, snippet: emailSnippet, tone });
    res.json({ draft });
  } catch (error: any) {
    console.error('Error generating draft:', error.message, error.stack);
    res.status(500).json({ error: error.message });
  }
});

// Suggest action for email
router.post('/suggest-action', async (req, res) => {
  try {
    const { from, subject, snippet, userLabels, userInstructions } = req.body;

    if (!from || !subject) {
      return res.status(400).json({ error: 'Missing required fields: from, subject' });
    }

    const emailSnippet = snippet || '';

    const recommendation = await suggestAction({
      from,
      subject,
      snippet: emailSnippet,
      userLabels,
      userInstructions
    });

    res.json(recommendation);
  } catch (error: any) {
    console.error('Error suggesting action:', error);
    res.status(500).json({ error: error.message });
  }
});

// Log action (audit trail)
router.post('/log-action', async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const {
      emailId,
      emailThreadId,
      emailFrom,
      emailSubject,
      emailSnippet,
      aiRecommendation,
      actualAction,
      actualMetadata,
      userOverrode,
      userFeedback
    } = req.body;

    if (!emailId || !emailFrom || !emailSubject || !aiRecommendation || !actualAction) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const logId = auditLogDb.create({
      userId,
      emailId,
      emailThreadId,
      emailFrom,
      emailSubject,
      emailSnippet,
      aiAction: aiRecommendation.action,
      aiConfidence: aiRecommendation.confidence,
      aiReason: aiRecommendation.reason,
      aiMetadata: aiRecommendation.metadata,
      actualAction,
      actualMetadata,
      userOverrode,
      userFeedback
    });

    res.json({ id: logId, success: true });
  } catch (error: any) {
    console.error('Error logging action:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get audit log
router.get('/audit-log', async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const limit = parseInt(req.query.limit as string) || 100;
    const logs = auditLogDb.findByUserId(userId, limit);

    res.json({ logs });
  } catch (error: any) {
    console.error('Error fetching audit log:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create or update pattern
router.post('/pattern', async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { patternType, patternValue, action, actionConfig, autoExecute } = req.body;

    if (!patternType || !patternValue || !action) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if pattern exists
    const existing = patternDb.findPattern(userId, patternType, patternValue);

    if (existing && typeof existing === 'object' && 'id' in existing) {
      // Update confirmation count
      patternDb.incrementConfirmation(existing.id as number);
      if (autoExecute !== undefined) {
        patternDb.setAutoExecute(existing.id as number, autoExecute);
      }
      res.json({ id: existing.id, updated: true });
    } else {
      // Create new pattern
      const patternId = patternDb.create({
        userId,
        patternType,
        patternValue,
        action,
        actionConfig,
        autoExecute: autoExecute || false
      });
      res.json({ id: patternId, created: true });
    }
  } catch (error: any) {
    console.error('Error creating/updating pattern:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user patterns
router.get('/patterns', async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const patterns = patternDb.findByUserId(userId);
    res.json({ patterns });
  } catch (error: any) {
    console.error('Error fetching patterns:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete pattern
router.delete('/pattern/:id', async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const patternId = parseInt(req.params.id);
    patternDb.delete(patternId);

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting pattern:', error);
    res.status(500).json({ error: error.message });
  }
});

// Execute action
router.post('/execute-action', async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const {
      emailId,
      emailThreadId,
      emailFrom,
      emailSubject,
      emailSnippet,
      action,
      metadata,
      aiRecommendation
    } = req.body;

    if (!emailId || !emailFrom || !emailSubject || !action) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await actionExecutor.execute({
      userId,
      emailId,
      emailThreadId,
      emailFrom,
      emailSubject,
      emailSnippet,
      action,
      metadata,
      aiRecommendation
    });

    res.json(result);
  } catch (error: any) {
    console.error('Error executing action:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user's Gmail labels
router.get('/labels', async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const labels = await gmailService.getLabels(userId);
    res.json({ labels });
  } catch (error: any) {
    console.error('Error fetching labels:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
