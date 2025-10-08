import OpenAI from 'openai';
import type { ActionRecommendation, EmailAction } from '../types/audit.js';

let openai: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY not configured');
    }
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }
  return openai;
}

export interface EmailClassification {
  needsReply: boolean;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
  priority?: 'high' | 'medium' | 'low';
  suggestedTone?: 'professional' | 'friendly';
}

/**
 * Classify email using GPT-4o-mini
 * Fast and cheap: $0.150 / 1M input tokens, $0.600 / 1M output tokens
 */
export async function classifyEmail(email: {
  from: string;
  subject: string;
  snippet: string;
}): Promise<EmailClassification> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY not configured');
  }

  const prompt = `Analyze this email and determine if it requires a reply from the recipient.

From: ${email.from}
Subject: ${email.subject}
Preview: ${email.snippet}

Classify this email with the following criteria:

1. Does it need a reply? Consider:
   - Direct questions or requests
   - Business correspondence requiring response
   - Personal messages expecting reply
   - Meeting requests (non-calendar)

   DO NOT reply to:
   - Newsletters, marketing emails
   - Automated notifications (GitHub, CI/CD, monitoring)
   - Receipts, invoices, order confirmations
   - FYI/informational only emails
   - Emails from no-reply addresses

2. If it needs a reply, what's the priority?
   - high: Urgent, time-sensitive, from important contacts
   - medium: Normal business correspondence
   - low: Can wait, not time-sensitive

3. What tone should the reply use?
   - professional: Business, formal
   - friendly: Personal, casual

Respond in JSON format:
{
  "needsReply": boolean,
  "confidence": "high" | "medium" | "low",
  "reason": "Brief explanation",
  "priority": "high" | "medium" | "low" (only if needsReply is true),
  "suggestedTone": "professional" | "friendly" (only if needsReply is true)
}`;

  try {
    const client = getOpenAI();
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are an email classification assistant. Analyze emails and determine if they require a reply. Be concise and accurate.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3, // Lower temperature for more consistent classifications
      max_tokens: 150
    });

    const result = JSON.parse(completion.choices[0].message.content || '{}');

    return {
      needsReply: result.needsReply || false,
      confidence: result.confidence || 'medium',
      reason: result.reason || 'Unable to determine',
      priority: result.priority,
      suggestedTone: result.suggestedTone
    };
  } catch (error: any) {
    console.error('OpenAI classification error:', error);

    // Fallback to conservative default if API fails
    return {
      needsReply: true,
      confidence: 'low',
      reason: `AI classification failed: ${error.message}. Defaulting to needs reply.`
    };
  }
}

/**
 * Suggest action for email using GPT-4o-mini
 * Returns the best action to take with metadata
 */
export async function suggestAction(email: {
  from: string;
  subject: string;
  snippet: string;
  userLabels?: string[];
  userInstructions?: string;
}): Promise<ActionRecommendation> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY not configured');
  }

  const labelsContext = email.userLabels?.length
    ? `\n\nUser's existing labels: ${email.userLabels.join(', ')}`
    : '';

  const instructionsContext = email.userInstructions
    ? `\n\nUser's preferences: ${email.userInstructions}`
    : '';

  const prompt = `Analyze this email and suggest the best action to take.

From: ${email.from}
Subject: ${email.subject}
Message: ${email.snippet}${labelsContext}${instructionsContext}

Available actions:
1. reply - Requires a response (questions, requests, business correspondence)
2. forward - Should be forwarded to someone else
3. label - Auto-file/categorize (newsletters, meeting confirmations, receipts, FYI)
4. calendar - Add to calendar (meeting invites not from calendar system)
5. task - Create a task (action items, to-dos)
6. skip - No action needed, leave in inbox

For each action type, provide appropriate metadata:
- reply: { draft, tone }
- forward: null (user will specify recipient)
- label: { labels: ["Work", "Important"], removeFromInbox: true/false }
- calendar: { title, startTime, endTime, location, description }
- task: { title, description, dueDate, project }
- skip: null

Choose the BEST action. If it's a newsletter → label. If it needs a reply → reply. If it's a meeting → calendar.

Respond in JSON format:
{
  "action": "reply" | "forward" | "label" | "calendar" | "task" | "skip",
  "confidence": "high" | "medium" | "low",
  "reason": "Brief explanation",
  "metadata": { /* action-specific data */ },
  "priority": "high" | "medium" | "low",
  "suggestedLabels": ["label1", "label2"] (optional, suggest based on user's existing labels)
}`;

  try {
    const client = getOpenAI();
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are an email action assistant. Analyze emails and suggest the most appropriate action. Be accurate and helpful.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 300
    });

    const result = JSON.parse(completion.choices[0].message.content || '{}');

    return {
      action: result.action || 'skip',
      confidence: result.confidence || 'medium',
      reason: result.reason || 'Unable to determine best action',
      metadata: result.metadata,
      priority: result.priority,
      suggestedLabels: result.suggestedLabels
    };
  } catch (error: any) {
    console.error('OpenAI action suggestion error:', error);

    // Fallback to conservative default
    return {
      action: 'skip',
      confidence: 'low',
      reason: `AI suggestion failed: ${error.message}. Defaulting to skip.`
    };
  }
}

/**
 * Generate email draft reply using GPT-4o-mini
 */
export async function generateDraft(email: {
  from: string;
  subject: string;
  snippet: string;
  tone?: 'professional' | 'friendly';
}): Promise<string> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY not configured');
  }

  const tone = email.tone || 'professional';
  const toneGuidance = tone === 'professional'
    ? 'Be professional, concise, and courteous.'
    : 'Be friendly, warm, and personable while remaining appropriate.';

  const prompt = `Write a reply to this email:

From: ${email.from}
Subject: ${email.subject}
Message: ${email.snippet}

${toneGuidance}

Write a clear, helpful reply that addresses the email appropriately. Keep it concise (2-4 sentences).`;

  try {
    const client = getOpenAI();
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful email assistant. Write professional, clear email replies.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 200
    });

    return completion.choices[0].message.content || 'Hi,\n\nThank you for your email. I\'ll review this and get back to you shortly.\n\nBest regards';
  } catch (error: any) {
    console.error('OpenAI draft generation error:', error);

    // Fallback to simple template
    return `Hi,\n\nThank you for your email regarding "${email.subject}".\n\nI appreciate you reaching out. I'll review this and get back to you shortly.\n\nBest regards`;
  }
}
