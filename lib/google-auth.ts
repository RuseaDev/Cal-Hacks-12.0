import { google } from 'googleapis';
import { readTokens } from './storage';
import { getOAuthClient } from './oauth-core';

let oauth2ClientInstance: any = null;

export function getOAuth2Client() {
    if (!oauth2ClientInstance) {
        oauth2ClientInstance = new google.auth.OAuth2(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            process.env.GOOGLE_REDIRECT_URI
        );
    }
    return oauth2ClientInstance;
}

export async function getGmailClient() {
    const tokens = await readTokens();
    if (!tokens) {
        throw new Error('Not authorized. Visit /api/auth first.');
    }
    
    // Check if refresh token exists
    if (!tokens.refresh_token) {
        throw new Error('No refresh token is set. Please re-authorize at /api/auth to obtain a refresh token.');
    }
    
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials(tokens);
    
    // Auto-refresh token if needed
    oauth2Client.on('tokens', (newTokens: any) => {
        console.log('Tokens refreshed');
    });
    
    return google.gmail({ version: 'v1', auth: oauth2Client });
}

export async function getCalendarClient() {
    const tokens = await readTokens();
    if (!tokens) {
        throw new Error('Not authorized. Visit /api/auth first.');
    }
    
    // Check if refresh token exists
    if (!tokens.refresh_token) {
        throw new Error('No refresh token is set. Please re-authorize at /api/auth to obtain a refresh token.');
    }
    
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials(tokens);
    
    return google.calendar({ version: 'v3', auth: oauth2Client });
}

export async function getClients() {
    return {
        gmail: await getGmailClient(),
        calendar: await getCalendarClient()
    };
}
