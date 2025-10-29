# Flyer2Cal - Next.js TypeScript Version

Automated event extraction from Gmail to Google Calendar using Next.js, TypeScript, and AI.

## Features

- **Gmail Integration**: Monitors Gmail inbox for new emails
- **AI-Powered Extraction**: Uses OpenAI GPT-4 to extract event information from emails
- **OCR Support**: Processes image attachments using Google Cloud Vision API
- **Calendar Integration**: Automatically creates Google Calendar events
- **Duplicate Prevention**: Prevents duplicate events from being created
- **TypeScript**: Fully typed codebase for better development experience

## Project Structure

```
calhacks/
├── app/
│   ├── api/
│   │   ├── auth/route.ts              # OAuth authorization
│   │   ├── oauth2callback/route.ts    # OAuth callback handler
│   │   ├── watch/route.ts             # Start Gmail watch
│   │   ├── debug/route.ts             # Debug information
│   │   └── gmail/webhook/route.ts     # Gmail push notifications
│   ├── dashboard/page.tsx             # Dashboard interface
│   ├── layout.tsx                     # Root layout
│   └── page.tsx                       # Home page
├── lib/
│   ├── google-auth.ts                 # Google API authentication
│   ├── storage.ts                     # Token and history storage
│   ├── utils.ts                       # Utility functions
│   ├── ocr-handler.ts                 # Image OCR processing
│   ├── ai-extractor.ts                # AI event extraction
│   └── gmail-processor.ts             # Gmail message processing
├── .env.local                         # Environment variables
├── next.config.ts                     # Next.js configuration
└── package.json                       # Dependencies
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

**Note**: The project has been successfully converted to TypeScript and builds without errors. All deprecation warnings have been resolved by updating to current package versions.

### 2. Configure Google Cloud

1. Create a project in Google Cloud Console
2. Enable Gmail API and Google Calendar API
3. Enable Cloud Vision API
4. Create OAuth 2.0 credentials (Web application)
5. Add authorized redirect URI: `https://your-domain.com/api/oauth2callback`
6. Create a Pub/Sub topic for Gmail push notifications
7. Grant Gmail publish permissions to the topic

### 3. Set up Environment Variables

Update `.env.local` with your credentials:

```env
# Google OAuth
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=https://your-domain.com/api/oauth2callback

# Google Cloud
TOPIC_NAME=projects/your-project/topics/gmail-notifications
VISION_KEY_PATH=./service-account-key.json

# OpenAI
OPENAI_API_KEY=sk-...

# App Config
BASE_URL=https://your-domain.com
DEFAULT_TZ=America/Los_Angeles
```

### 4. Development

```bash
npm run dev
```

### 5. Deployment

1. Deploy to Vercel, AWS, or your hosting platform
2. Ensure persistent storage for `tokens.json` and `history.json`
3. Visit `/api/auth` to authorize
4. POST to `/api/watch` to start Gmail monitoring

## Key Differences from Express Version

- **Routes**: Uses Next.js App Router with `route.ts` files
- **Body Parsing**: Built-in with `await request.json()`
- **Environment**: `.env.local` automatically loaded
- **Response**: Uses `NextResponse.json()` and `new NextResponse()`
- **HTML Pages**: React Server Components in `app/` directory
- **Static Files**: Uses `public/` folder

## API Endpoints

- `GET /api/auth` - Start OAuth flow
- `GET /api/oauth2callback` - Handle OAuth callback
- `POST /api/watch` - Start Gmail watch
- `GET /api/debug` - View debug information
- `POST /api/gmail/webhook` - Gmail push notification handler

## Deployment Platforms

### Vercel
- **Pros**: Easy, free tier, automatic HTTPS, great DX
- **Cons**: Serverless limitations, need external storage for tokens
- **Notes**: Use Vercel KV or external database for token storage

### Railway/Render
- **Pros**: Persistent filesystem, simple deployment
- **Cons**: Paid plans, requires container understanding
- **Notes**: Tokens stored on persistent disk

### AWS (EC2/ECS)
- **Pros**: Full control, scalable, enterprise-ready
- **Cons**: More complex setup, higher cost
- **Notes**: Use EFS or S3 for token storage

### Self-hosted (VPS)
- **Pros**: Complete control, predictable costs
- **Cons**: Manual server management, security responsibility
- **Notes**: Use PM2 or systemd for process management

## TypeScript Benefits

- **Type Safety**: Compile-time error checking
- **Better IntelliSense**: Enhanced IDE support
- **Refactoring**: Safer code changes
- **Documentation**: Types serve as inline documentation
- **Maintainability**: Easier to maintain large codebases