/**
 * Email Classification Service
 * Hybrid approach: Rule-based filtering + AI for gray areas
 */

export interface ClassificationResult {
  needsReply: boolean;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
  method: 'rule-based' | 'ai';
}

/**
 * Rule-based classification - filters obvious non-replies
 * Returns null if email needs AI classification (gray area)
 */
export function classifyByRules(email: {
  from: string;
  subject: string;
  snippet: string;
}): ClassificationResult | null {
  const fromLower = email.from.toLowerCase();
  const subjectLower = email.subject.toLowerCase();
  const snippetLower = email.snippet.toLowerCase();

  // Rule 1: No-reply addresses
  const noReplyPatterns = [
    'noreply@',
    'no-reply@',
    'no_reply@',
    'donotreply@',
    'do-not-reply@',
    'notifications@',
    'notify@',
    'alerts@',
    'automated@',
    'auto@'
  ];

  if (noReplyPatterns.some(pattern => fromLower.includes(pattern))) {
    return {
      needsReply: false,
      confidence: 'high',
      reason: 'Automated sender (no-reply address)',
      method: 'rule-based'
    };
  }

  // Rule 2: Marketing/Newsletter indicators
  const unsubscribeIndicators = ['unsubscribe', 'opt out', 'manage preferences'];
  const hasUnsubscribe = unsubscribeIndicators.some(
    indicator => snippetLower.includes(indicator)
  );

  const marketingKeywords = [
    'newsletter',
    'promotional',
    'special offer',
    'discount',
    'sale',
    'webinar',
    'event reminder'
  ];
  const hasMarketingKeywords = marketingKeywords.some(
    keyword => subjectLower.includes(keyword) || snippetLower.includes(keyword)
  );

  if (hasUnsubscribe && hasMarketingKeywords) {
    return {
      needsReply: false,
      confidence: 'high',
      reason: 'Marketing/Newsletter email',
      method: 'rule-based'
    };
  }

  // Rule 3: Common automated notifications
  const automatedSubjects = [
    '[github]',
    '[jira]',
    '[slack]',
    'ci/cd',
    'build',
    'deployment',
    'monitoring alert',
    'error report',
    'status update',
    'order confirmation',
    'receipt',
    'invoice',
    'payment received',
    'shipment'
  ];

  if (automatedSubjects.some(keyword => subjectLower.includes(keyword))) {
    return {
      needsReply: false,
      confidence: 'high',
      reason: 'Automated notification or system alert',
      method: 'rule-based'
    };
  }

  // Rule 4: Calendar invites (backup - these should be filtered elsewhere)
  if (subjectLower.includes('invitation:') || subjectLower.includes('invite:')) {
    return {
      needsReply: false,
      confidence: 'medium',
      reason: 'Calendar invitation',
      method: 'rule-based'
    };
  }

  // Rule 5: FYI emails
  if (
    subjectLower.startsWith('fyi:') ||
    subjectLower.startsWith('fyi -') ||
    snippetLower.startsWith('fyi')
  ) {
    return {
      needsReply: false,
      confidence: 'medium',
      reason: 'FYI/Informational only',
      method: 'rule-based'
    };
  }

  // Rule 6: Strong reply indicators
  const replyIndicators = [
    '?', // Contains questions
    'please respond',
    'please reply',
    'waiting for your',
    'need your',
    'can you',
    'could you',
    'would you',
    'let me know',
    'looking forward to hearing'
  ];

  const hasReplyIndicator = replyIndicators.some(indicator => {
    if (indicator === '?') {
      // Check if there's a question mark in the snippet
      return snippetLower.includes('?');
    }
    return snippetLower.includes(indicator);
  });

  if (hasReplyIndicator) {
    return {
      needsReply: true,
      confidence: 'high',
      reason: 'Contains direct question or request for response',
      method: 'rule-based'
    };
  }

  // Gray area - needs AI classification
  return null;
}

/**
 * AI-based classification for gray area emails
 * TODO: Integrate with Claude/GPT API
 */
export async function classifyByAI(email: {
  from: string;
  subject: string;
  snippet: string;
}): Promise<ClassificationResult> {
  // Placeholder: Simple heuristic until AI is integrated
  // In future: Call Claude API with user's preferences from Settings

  const snippetLower = email.snippet.toLowerCase();

  // Temporary heuristic: Look for personal conversation indicators
  const personalIndicators = ['hi', 'hello', 'dear', 'thanks', 'thank you'];
  const hasPersonalTouch = personalIndicators.some(
    indicator => snippetLower.startsWith(indicator)
  );

  if (hasPersonalTouch) {
    return {
      needsReply: true,
      confidence: 'medium',
      reason: 'Personal correspondence detected',
      method: 'ai'
    };
  }

  // Default: assume it needs a reply (conservative approach)
  return {
    needsReply: true,
    confidence: 'low',
    reason: 'Unable to determine - defaulting to needs reply',
    method: 'ai'
  };
}

/**
 * Main classification function - uses hybrid approach
 */
export async function classifyEmail(email: {
  from: string;
  subject: string;
  snippet: string;
}): Promise<ClassificationResult> {
  // Try rule-based first
  const ruleResult = classifyByRules(email);

  if (ruleResult !== null) {
    return ruleResult;
  }

  // Fall back to AI for gray areas
  return await classifyByAI(email);
}
