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

// AI endpoints
export const aiApi = {
  classifyEmail: async (email: { from: string; subject: string; snippet: string }) => {
    const res = await fetch(`${API_URL}/api/ai/classify-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(email)
    });
    if (!res.ok) {
      throw new Error(`Failed to classify email: ${res.statusText}`);
    }
    return res.json();
  },

  generateDraft: async (email: {
    from: string;
    subject: string;
    snippet: string;
    tone?: 'professional' | 'friendly';
  }) => {
    const res = await fetch(`${API_URL}/api/ai/generate-draft`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(email)
    });
    if (!res.ok) {
      throw new Error(`Failed to generate draft: ${res.statusText}`);
    }
    const data = await res.json();
    return data.draft;
  }
};

// Helper function for backward compatibility
export const generateDraft = aiApi.generateDraft;

// Action execution and audit trail
export const actionApi = {
  suggestAction: async (email: {
    from: string;
    subject: string;
    snippet: string;
    userLabels?: string[];
    userInstructions?: string;
  }) => {
    const res = await fetch(`${API_URL}/api/ai/suggest-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(email)
    });
    if (!res.ok) {
      throw new Error(`Failed to suggest action: ${res.statusText}`);
    }
    return res.json();
  },

  executeAction: async (data: {
    emailId: string;
    emailThreadId?: string;
    emailFrom: string;
    emailSubject: string;
    emailSnippet?: string;
    action: string;
    metadata?: any;
    aiRecommendation?: any;
  }) => {
    const res = await fetch(`${API_URL}/api/ai/execute-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      throw new Error(`Failed to execute action: ${res.statusText}`);
    }
    return res.json();
  },

  getAuditLog: async (limit = 100) => {
    const res = await fetch(`${API_URL}/api/ai/audit-log?limit=${limit}`, {
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch audit log: ${res.statusText}`);
    }
    return res.json();
  },

  getLabels: async () => {
    const res = await fetch(`${API_URL}/api/ai/labels`, {
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch labels: ${res.statusText}`);
    }
    return res.json();
  },

  createPattern: async (data: {
    patternType: 'sender' | 'subject' | 'combined';
    patternValue: string;
    action: string;
    actionConfig?: any;
    autoExecute?: boolean;
  }) => {
    const res = await fetch(`${API_URL}/api/ai/pattern`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      throw new Error(`Failed to create pattern: ${res.statusText}`);
    }
    return res.json();
  },

  getPatterns: async () => {
    const res = await fetch(`${API_URL}/api/ai/patterns`, {
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch patterns: ${res.statusText}`);
    }
    return res.json();
  },

  deletePattern: async (id: number) => {
    const res = await fetch(`${API_URL}/api/ai/pattern/${id}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    if (!res.ok) {
      throw new Error(`Failed to delete pattern: ${res.statusText}`);
    }
    return res.json();
  }
};
