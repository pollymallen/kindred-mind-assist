import { Router } from 'express';
import passport from '../config/passport.js';
import { tokenDb } from '../config/database.js';

const router = Router();

// Initiate Google OAuth flow
router.get('/google', passport.authenticate('google', {
  scope: [
    'profile',
    'email',
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.modify'
  ],
  accessType: 'offline',
  prompt: 'consent'
}));

// Google OAuth callback
router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: '/auth/failed' }),
  (req, res) => {
    // Successful authentication, redirect to frontend
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
    res.redirect(`${frontendUrl}/settings?auth=success`);
  }
);

// Auth failed
router.get('/failed', (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
  res.redirect(`${frontendUrl}/settings?auth=failed`);
});

// Get current user session
router.get('/session', (req, res) => {
  if (req.isAuthenticated()) {
    res.json({
      authenticated: true,
      user: req.user
    });
  } else {
    res.json({
      authenticated: false
    });
  }
});

// Logout
router.post('/logout', (req, res) => {
  const userId = (req.user as any)?.id;

  req.logout((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }

    // Optionally delete tokens on logout
    if (userId) {
      tokenDb.delete(userId);
    }

    res.json({ message: 'Logged out successfully' });
  });
});

export default router;
