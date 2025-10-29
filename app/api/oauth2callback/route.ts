import { NextResponse } from 'next/server';
import { getOAuth2Client } from '@/lib/google-auth';
import { writeTokens } from '@/lib/storage';

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const code = searchParams.get('code');
        
        if (!code) {
            return NextResponse.json(
                { error: 'No code provided' },
                { status: 400 }
            );
        }
        
        const oauth2Client = getOAuth2Client();
        const { tokens } = await oauth2Client.getToken(code);
        
        await writeTokens(tokens);
        
        return new NextResponse(
            'Authorized! Now POST /api/watch to start push notifications.',
            { status: 200 }
        );
    } catch (error: any) {
        console.error('OAuth error:', error);
        return NextResponse.json(
            { error: 'OAuth error: ' + error.message },
            { status: 500 }
        );
    }
}
