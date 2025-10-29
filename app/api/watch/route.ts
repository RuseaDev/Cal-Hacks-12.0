import { NextResponse } from 'next/server';
import { getGmailClient } from '@/lib/google-auth';
import { writeHistory } from '@/lib/storage';

export async function POST() {
    try {
        const gmail = await getGmailClient();
        const topicName = process.env.TOPIC_NAME;
        
        if (!topicName) {
            return NextResponse.json(
                { error: 'TOPIC_NAME missing in .env.local' },
                { status: 500 }
            );
        }
        
        const watchResp = await gmail.users.watch({
            userId: 'me',
            requestBody: {
                topicName,
                labelIds: ['INBOX'],
                labelFilterAction: 'include'
            }
        });
        
        const historyId = watchResp.data.historyId;
        const expiration = watchResp.data.expiration;
        
        await writeHistory({ lastHistoryId: historyId });
        
        console.log('Gmail watch response:', JSON.stringify(watchResp.data, null, 2));
        
        return NextResponse.json({
            message: 'Watch started',
            historyId,
            expiration: new Date(Number(expiration)).toISOString(),
            watchData: watchResp.data
        });
    } catch (error: any) {
        console.error('Watch error:', error);
        return NextResponse.json(
            { error: error.message },
            { status: 500 }
        );
    }
}