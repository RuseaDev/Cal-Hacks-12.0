import { NextResponse } from 'next/server';
import { handleGmailChanges } from '@/lib/gmail-processor';

export async function POST(request: Request) {
    // Acknowledge immediately to prevent retries
    const response = NextResponse.json({ status: 'OK' });
    
    try {
        const body = await request.json();
        const msg = body?.message;
        
        if (!msg) {
            return response;
        }
        
        const data = JSON.parse(
            Buffer.from(msg.data, 'base64').toString('utf8')
        );
        const incomingHistoryId = data.historyId;
        
        // Process asynchronously (don't await)
        handleGmailChanges(incomingHistoryId).catch(err => {
            console.error('Webhook handling error:', err);
        });
        
    } catch (error) {
        console.error('Webhook parsing error:', error);
    }
    
    return response;
}
