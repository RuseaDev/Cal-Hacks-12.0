import { NextResponse } from 'next/server';
import { extractEventJSONWithAI } from '@/lib/ai-extractor';

export async function GET() {
    const testEmail = `
SUBJECT: Pizza Party
FROM: friend@example.com
EMAIL DATE: ${new Date().toString()}

EMAIL BODY:
Join us for a pizza party!
Date: Tomorrow at 6pm
Location: Student Center Room 101
    `;
    
    try {
        const result = await extractEventJSONWithAI(
            testEmail,
            new Date().toString(),
            'America/Los_Angeles'
        );
        
        return NextResponse.json({
            success: true,
            result
        });
    } catch (error) {
        return NextResponse.json({
            success: false,
            error: error.message,
            stack: error.stack
        }, { status: 500 });
    }
}