import { Router } from 'express';
import passport from '../config/passport.js';
import { userDb, tokenDb } from '../config/database.js';

const router = Router();

// Middleware to require authentication
const requireAuth = (req: any, res: any, next: any) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: 'Authentication required' });
};

// ========== Email/Password Authentication ==========

// Signup
router.post('/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Check if user exists
    const existing = userDb.findByEmail(email);
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Create user
    const { id, verificationToken } = await userDb.createWithPassword(email, password, name);

    // TODO: Send verification email
    console.log('📧 Email verification token:', verificationToken);
    console.log(`   Verification URL: ${process.env.BACKEND_URL || 'http://localhost:3001'}/auth/verify-email/${verificationToken}`);

    // Auto-login after signup
    const user: any = userDb.findById(id);
    req.login(user, (err) => {
      if (err) {
        console.error('Login after signup failed:', err);
        return res.status(500).json({ error: 'Signup succeeded but login failed' });
      }
      res.json({
        success: true,
        user: { id: user.id, email: user.email, name: user.name }
      });
    });
  } catch (error: any) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Signup failed' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await userDb.verifyPassword(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    req.login(user, (err) => {
      if (err) {
        console.error('Login failed:', err);
        return res.status(500).json({ error: 'Login failed' });
      }
      res.json({
        success: true,
        user: { id: user.id, email: user.email, name: user.name }
      });
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Verify email
router.get('/verify-email/:token', (req, res) => {
  try {
    userDb.verifyEmail(req.params.token);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
    res.redirect(`${frontendUrl}/login?verified=true`);
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(400).json({ error: 'Invalid or expired verification token' });
  }
});

// Request password reset
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email required' });
    }

    const user = userDb.findByEmail(email);

    if (!user) {
      // Don't reveal if email exists
      return res.json({ message: 'If that email exists, a reset link has been sent' });
    }

    const token = userDb.createPasswordResetToken(email);

    // TODO: Send reset email
    console.log('🔑 Password reset token:', token);
    console.log(`   Reset URL: ${process.env.FRONTEND_URL || 'http://localhost:8080'}/reset-password?token=${token}`);

    res.json({ message: 'If that email exists, a reset link has been sent' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to process request' });
  }
});

// Reset password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ error: 'Token and password required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const success = await userDb.resetPassword(token, password);
    if (!success) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// ========== Google OAuth Integration (for Gmail/Calendar) ==========

// Connect Gmail - requires authentication
router.get('/connect/gmail', requireAuth, passport.authenticate('google', {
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

// Gmail OAuth callback (new endpoint)
router.get(
  '/connect/gmail/callback',
  passport.authenticate('google', { failureRedirect: '/settings?error=gmail_failed' }),
  (req, res) => {
    // Check if user is authenticated after OAuth
    if (!req.isAuthenticated()) {
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:8080'}/settings?error=not_logged_in`);
    }
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
    res.redirect(`${frontendUrl}/settings?gmail=connected`);
  }
);

// Legacy OAuth callback (for old Google Console config)
router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: '/settings?error=gmail_failed' }),
  (req, res) => {
    // Check if user is authenticated after OAuth
    if (!req.isAuthenticated()) {
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:8080'}/settings?error=not_logged_in`);
    }
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8080';
    res.redirect(`${frontendUrl}/settings?gmail=connected`);
  }
);

// Disconnect OAuth integration
router.post('/disconnect/:provider', requireAuth, (req, res) => {
  try {
    const user = req.user as any;
    const provider = req.params.provider;

    tokenDb.delete(user.id, provider);
    res.json({ success: true, message: `${provider} disconnected` });
  } catch (error) {
    console.error('Disconnect error:', error);
    res.status(500).json({ error: 'Failed to disconnect integration' });
  }
});

// Get integration status
router.get('/integrations/status', requireAuth, (req, res) => {
  try {
    const user = req.user as any;

    const gmail = tokenDb.findByUserAndProvider(user.id, 'google_gmail');
    const calendar = tokenDb.findByUserAndProvider(user.id, 'google_calendar');
    const asana = tokenDb.findByUserAndProvider(user.id, 'asana');

    res.json({
      gmail: !!gmail,
      calendar: !!calendar,
      asana: !!asana
    });
  } catch (error) {
    console.error('Integration status error:', error);
    res.status(500).json({ error: 'Failed to get integration status' });
  }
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
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }

    // Don't delete OAuth tokens - they should persist between sessions
    // Users can manually disconnect integrations in Settings if needed

    res.json({ message: 'Logged out successfully' });
  });
});

export default router;
