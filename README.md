# F*CK YES

Your Personal Relationship Attorney - AI-assisted negotiation for relationships and encounters.

## What This Is

A communication tool that helps people establish clear mutual understanding before romantic and intimate encounters. Each user has an ongoing relationship with an AI "attorney" who knows them deeply and advocates for their interests when negotiating with others.

## Quick Start (Local Development)

1. Clone this repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up your API key:
   ```bash
   cp .env.example .env.local
   ```
   Then edit `.env.local` and add your Anthropic API key from [console.anthropic.com](https://console.anthropic.com/)

4. Run the development server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000)

## Deploy to Vercel (Free)

### Option 1: One-Click Deploy
1. Push this code to a GitHub repository
2. Go to [vercel.com](https://vercel.com)
3. Sign up / log in with GitHub
4. Click "New Project"
5. Import your GitHub repository
6. **Add Environment Variable**: In the deployment settings, add:
   - Name: `ANTHROPIC_API_KEY`
   - Value: Your API key from [console.anthropic.com](https://console.anthropic.com/)
7. Click "Deploy"

That's it. Vercel handles everything.

### Option 2: Vercel CLI
```bash
npm install -g vercel
vercel
```
Then add your environment variable in the Vercel dashboard under Project Settings → Environment Variables.

## How It Works

1. **User-Attorney Relationship**: Each user chats with their personal AI attorney. The attorney learns about their desires, limits, patterns, and history over time.

2. **Memory**: Conversation history is stored in the browser (localStorage). Your attorney remembers everything you've discussed.

3. **Synthesis Documents**: When preparing for an encounter, the attorney helps you generate a "Synthesis Input Document" - a summary of what you consent to share with potential partners.

4. **Negotiation**: Multiple users' attorneys negotiate on their behalf, generating mutual agreements.

## Current Features

- ✅ Chat interface with AI attorney
- ✅ Persistent memory (browser storage)
- ✅ Export conversations
- ✅ Mobile-responsive design

## Roadmap

- [ ] User authentication
- [ ] Database storage (Supabase)
- [ ] Hub for attorney-to-attorney negotiation
- [ ] Face photo identity verification
- [ ] Agreement signing and storage
- [ ] Web of trust verification

## Architecture

```
User <-> Attorney (AI) <-> Hub <-> Other Attorneys <-> Other Users
         [private]      [public key only]   [private]
```

- Private conversations stay private
- Only authorized information enters the Hub
- Agreements require signatures from all parties

## Tech Stack

- Next.js 14
- React 18
- Claude API (Anthropic)
- localStorage (MVP) → Supabase (production)

## License

MIT
