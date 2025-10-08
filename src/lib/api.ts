/**
 * API client for backend communication
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const api = {
  // Auth endpoints
  auth: {
    getSession: async () => {
      const res = await fetch(`${API_BASE_URL}/auth/session`, {
        credentials: 'include'
      });
      return res.json();
    },

    initiateGoogleOAuth: () => {
      // Redirect to backend OAuth endpoint
      window.location.href = `${API_BASE_URL}/auth/google`;
    },

    logout: async () => {
      const res = await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include'
      });
      return res.json();
    }
  },

  // Gmail endpoints
  gmail: {
    getUnreadEmails: async (maxResults = 10) => {
      const res = await fetch(`${API_BASE_URL}/api/gmail/emails/unread?maxResults=${maxResults}`, {
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to fetch emails');
      return res.json();
    },

    sendEmail: async (data: { to: string; subject: string; body: string; threadId?: string }) => {
      const res = await fetch(`${API_BASE_URL}/api/gmail/emails/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error('Failed to send email');
      return res.json();
    },

    markAsRead: async (messageId: string) => {
      const res = await fetch(`${API_BASE_URL}/api/gmail/emails/${messageId}/read`, {
        method: 'POST',
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to mark email as read');
      return res.json();
    }
  }
};
