import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { userDb, tokenDb } from './database.js';

if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  throw new Error('Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment variables');
}

// Google OAuth Strategy - Now used for Gmail/Calendar integration (not primary login)
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/auth/connect/gmail/callback',
      passReqToCallback: true
    },
    async (req: any, accessToken, refreshToken, profile, done) => {
      try {
        console.log('📧 OAuth callback received');
        console.log('Profile:', profile?.id, profile?.displayName);
        console.log('Session user:', req.user?.id);

        // User must be logged in to connect OAuth (we'll enforce this in routes)
        const user = req.user;

        if (!user) {
          console.error('❌ No user in session during OAuth callback');
          return done(new Error('Must be logged in to connect OAuth services'));
        }

        const googleId = profile.id;
        console.log(`✅ Connecting Gmail for user ${user.id}`);

        // Store OAuth tokens for gmail (we'll add calendar later)
        // For now, default to 'google_gmail' provider
        tokenDb.upsert(user.id, 'google_gmail', {
          provider_user_id: googleId,
          access_token: accessToken,
          refresh_token: refreshToken,
          expiry_date: Date.now() + 3600 * 1000,
          scope: (profile._json as any).scope || ''
        });

        console.log(`✅ Gmail connected for user ${user.id}`);
        done(null, user);
      } catch (error) {
        console.error('❌ OAuth strategy error:', error);
        done(error as Error);
      }
    }
  )
);

// Serialize user for session
passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser((id: number, done) => {
  try {
    const user = userDb.findById(id);
    done(null, user || null);
  } catch (error) {
    done(error as Error);
  }
});

export default passport;
