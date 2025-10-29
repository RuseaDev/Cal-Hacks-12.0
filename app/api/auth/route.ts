import { NextResponse } from 'next/server';
import { getOAuth2Client } from '@/lib/google-auth';

const SCOPES = [
    'https://www.googleapis.com/auth/gmail.modify',
    'https://www.googleapis.com/auth/calendar.events'
];

export async function GET() {
    const oauth2Client = getOAuth2Client();
    
    const url = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent', // Force consent to get refresh token
        scope: SCOPES,
        include_granted_scopes: true
    });
    
    return NextResponse.redirect(url);
}
