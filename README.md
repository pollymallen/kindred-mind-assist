# Kindred Mind Assist

An AI-powered email assistant that helps you manage your inbox with intelligent action suggestions, draft generation, and workflow automation.

## Features

- **Email/Password Authentication**: Secure user accounts with session-based authentication
- **Gmail Integration**: Connect your Gmail account via OAuth for seamless email management
- **AI Action Suggestions**: Get smart recommendations for each email (reply, forward, skip, schedule, etc.)
- **Draft Generation**: AI-powered email draft generation with customizable tone
- **Multi-Action Workflow**: Execute multiple actions on emails with full audit trail
- **Persistent OAuth Tokens**: Gmail connection persists between sessions - connect once, use forever
- **Protected Routes**: Secure authentication flow with automatic redirects

## Project info

**URL**: https://lovable.dev/projects/e72e2dd3-9e3b-4562-922d-2d747c331439

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/e72e2dd3-9e3b-4562-922d-2d747c331439) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

### Frontend
- **Vite** - Fast build tool and dev server
- **TypeScript** - Type safety
- **React** - UI framework
- **shadcn-ui** - Component library
- **Tailwind CSS** - Styling
- **React Router** - Client-side routing with protected routes
- **TanStack Query** - Data fetching and caching

### Backend
- **Express** - Node.js web framework
- **Passport.js** - Authentication middleware
- **SQLite** - Local database for users and OAuth tokens
- **Google OAuth 2.0** - Gmail integration
- **bcrypt** - Password hashing
- **OpenAI API** - AI-powered email suggestions and drafts

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Google OAuth credentials (for Gmail integration)
- OpenAI API key (for AI features)

### Installation

1. **Clone the repository**
   ```sh
   git clone <YOUR_GIT_URL>
   cd kindred-mind-assist
   ```

2. **Install dependencies**
   ```sh
   # Install frontend dependencies
   npm install

   # Install backend dependencies
   cd backend
   npm install
   ```

3. **Set up environment variables**

   Create `backend/.env`:
   ```env
   PORT=3001
   FRONTEND_URL=http://localhost:8080

   # Google OAuth (get from Google Cloud Console)
   GOOGLE_CLIENT_ID=your_client_id
   GOOGLE_CLIENT_SECRET=your_client_secret
   GOOGLE_REDIRECT_URI=http://localhost:3001/auth/google/callback

   # Session secret (generate a random string)
   SESSION_SECRET=your_random_secret

   # OpenAI API key
   OPENAI_API_KEY=your_openai_key
   ```

4. **Start the development servers**
   ```sh
   # In the root directory (frontend)
   npm run dev

   # In a new terminal (backend)
   cd backend
   npm run dev
   ```

5. **Access the application**
   - Frontend: http://localhost:8080
   - Backend: http://localhost:3001

### First-Time Setup

1. Navigate to http://localhost:8080
2. Click "Sign up" to create an account
3. Log in with your email and password
4. Go to Settings and click "Connect" under Email to link your Gmail account
5. Your Gmail connection will persist between sessions!

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/e72e2dd3-9e3b-4562-922d-2d747c331439) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
