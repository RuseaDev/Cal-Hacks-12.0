import { NextResponse } from 'next/server';
import { readTokens, readHistory } from '@/lib/storage';

export async function GET() {
    const tokens = await readTokens();
    const history = await readHistory();
    
    return NextResponse.json({
        topicName: process.env.TOPIC_NAME,
        baseUrl: process.env.BASE_URL,
        redirect: process.env.GOOGLE_REDIRECT_URI,
        hasTokens: !!tokens,
        lastHistoryId: history?.lastHistoryId || null,
        defaultTZ: process.env.DEFAULT_TZ || 'America/Los_Angeles'
    });
}
