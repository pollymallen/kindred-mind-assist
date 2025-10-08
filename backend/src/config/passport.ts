import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { userDb, tokenDb } from './database.js';

if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  throw new Error('Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment variables');
}

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/auth/google/callback',
      scope: [
        'profile',
        'email',
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/gmail.send',
        'https://www.googleapis.com/auth/gmail.modify'
      ]
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const googleId = profile.id;
        const email = profile.emails?.[0]?.value || '';
        const name = profile.displayName;
        const picture = profile.photos?.[0]?.value;

        // Find or create user
        let user: any = userDb.findByGoogleId(googleId);

        if (!user) {
          const userId = userDb.create(googleId, email, name, picture);
          user = { id: userId, google_id: googleId, email, name, picture };
        } else {
          // Update user info
          userDb.update(user.id, { email, name, picture });
          user = { ...user, email, name, picture };
        }

        // Store OAuth tokens
        tokenDb.upsert(user.id, {
          access_token: accessToken,
          refresh_token: refreshToken,
          expiry_date: Date.now() + 3600 * 1000, // 1 hour from now
          scope: profile._json.scope
        });

        done(null, user);
      } catch (error) {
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
    const user = userDb.findByGoogleId(String(id));
    done(null, user);
  } catch (error) {
    done(error);
  }
});

export default passport;
