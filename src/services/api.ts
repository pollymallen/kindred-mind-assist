const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Auth endpoints
export const authApi = {
  getSession: async () => {
    const res = await fetch(`${API_URL}/auth/session`, {
      credentials: 'include'
    });
    return res.json();
  },

  logout: async () => {
    const res = await fetch(`${API_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include'
    });
    return res.json();
  }
};

// Gmail endpoints
export const gmailApi = {
  getUnreadEmails: async (maxResults = 10) => {
    const res = await fetch(`${API_URL}/api/gmail/emails/unread?maxResults=${maxResults}`, {
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch emails: ${res.statusText}`);
    }
    return res.json();
  },

  sendEmail: async (to: string, subject: string, body: string, threadId?: string) => {
    const res = await fetch(`${API_URL}/api/gmail/emails/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ to, subject, body, threadId })
    });
    if (!res.ok) {
      throw new Error(`Failed to send email: ${res.statusText}`);
    }
    return res.json();
  },

  markAsRead: async (messageId: string) => {
    const res = await fetch(`${API_URL}/api/gmail/emails/${messageId}/read`, {
      method: 'POST',
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error(`Failed to mark as read: ${res.statusText}`);
    }
    return res.json();
  }
};

// Helper to generate AI draft (placeholder for now)
export const generateDraft = async (emailContext: {
  from: string;
  subject: string;
  snippet: string;
}): Promise<string> => {
  // TODO: Integrate with AI service (OpenAI, Anthropic, etc.)
  // For now, return a simple template
  return `Hi,

Thank you for your email regarding "${emailContext.subject}".

I appreciate you reaching out. I'll review this and get back to you shortly.

Best regards`;
};
