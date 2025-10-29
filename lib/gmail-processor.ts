import { getClients } from './google-auth';
import { readHistory, writeHistory, isRecentlyProcessed, markAsProcessed } from './storage';
import { extractTextFromPayload, cleanSubjectForTitle, guessTitleFromText } from './utils';
import { collectImageAttachments, fetchAttachmentBuffer, ocrImages } from './ocr-handler';
import { extractEventJSONWithAI, naiveFallbackParse } from './ai-extractor';

let processedLabelId: string | null = null;

// Ensure "EventProcessed" label exists
async function ensureProcessedLabel(gmail: any): Promise<string> {
    if (processedLabelId) return processedLabelId;
    
    const list = await gmail.users.labels.list({ userId: 'me' });
    const existing = (list.data.labels || []).find(
        (l: any) => l.name === 'EventProcessed'
    );
    
    if (existing) {
        processedLabelId = existing.id;
        return processedLabelId!;
    }
    
    const created = await gmail.users.labels.create({
        userId: 'me',
        requestBody: {
            name: 'EventProcessed',
            labelListVisibility: 'labelShow',
            messageListVisibility: 'show'
        }
    });
    
    processedLabelId = created.data.id;
    return processedLabelId!;
}

// Handle Gmail changes
export async function handleGmailChanges(incomingHistoryId: string): Promise<void> {
    const { gmail } = await getClients();
    const history = await readHistory();
    let lastHistoryId = history?.lastHistoryId || incomingHistoryId;
    
    const historyResp = await gmail.users.history.list({
        userId: 'me',
        startHistoryId: lastHistoryId,
        historyTypes: ['messageAdded'],
        maxResults: 1000
    });
    
    const historyItems = historyResp.data.history || [];
    const messageIdSet = new Set<string>();
    
    for (const h of historyItems) {
        const added = h.messagesAdded || [];
        for (const ma of added) {
            if (ma.message?.id) {
                messageIdSet.add(ma.message.id);
            }
        }
    }
    
    // Process each unique message
    for (const id of messageIdSet) {
        await processMessageById(id);
    }
    
    // Update history pointer
    if (historyResp.data.historyId) {
        lastHistoryId = historyResp.data.historyId;
    } else {
        lastHistoryId = incomingHistoryId;
    }
    
    await writeHistory({ lastHistoryId });
}

// Process individual message
async function processMessageById(messageId: string): Promise<void> {
    if (isRecentlyProcessed(messageId)) return;
    markAsProcessed(messageId);
    
    const { gmail, calendar } = await getClients();
    const processedLabel = await ensureProcessedLabel(gmail);
    const tz = process.env.DEFAULT_TZ || 'America/Los_Angeles';
    
    // Fetch message
    const msg = await gmail.users.messages.get({
        userId: 'me',
        id: messageId,
        format: 'full'
    });
    
    // Check if already processed
    const labelIds = msg.data.labelIds || [];
    if (labelIds.includes(processedLabel)) return;
    
    // Extract headers
    const headers = Object.fromEntries(
        (msg.data.payload?.headers || []).map((h: any) => [
            h.name.toLowerCase(), 
            h.value
        ])
    );
    
    const subject = headers['subject'] || '(no subject)';
    const from = headers['from'] || '';
    const dateHeader = headers['date'] || new Date().toString();
    
    // Extract body text
    const bodyText = extractTextFromPayload(msg.data.payload);
    
    // OCR images
    const imageMetas = await collectImageAttachments(gmail, msg.data);
    let ocrTexts: string[] = [];
    
    if (imageMetas.length) {
        const bufs: Buffer[] = [];
        for (const meta of imageMetas) {
            try {
                bufs.push(
                    await fetchAttachmentBuffer(gmail, messageId, meta.id)
                );
            } catch (e: any) {
                console.error('Attachment fetch failed:', meta.filename, e?.message);
            }
        }
        
        try {
            ocrTexts = await ocrImages(bufs);
        } catch (e: any) {
            console.error('OCR failed:', e?.message);
        }
    }
    
    // Combine all text
    const combined = [
        `SUBJECT: ${subject}`,
        `FROM: ${from}`,
        `EMAIL DATE: ${dateHeader}`,
        '',
        'EMAIL BODY (plain/html):',
        bodyText || '(no text body)',
        '',
        'OCR FROM IMAGE ATTACHMENTS:',
        ocrTexts.length ? ocrTexts.join('\n\n---\n\n') : '(no OCR text)'
    ].join('\n');
    
    // Try AI extraction
    let ext = await extractEventJSONWithAI(combined, dateHeader, tz);
    
    // Try fallback if AI fails
    if (!ext.is_event || (ext.confidence ?? 0) < 0.75) {
        const fb = naiveFallbackParse(combined, dateHeader, tz);
        if (fb) ext = fb;
    }
    
    // If not an event, mark as read and skip
    if (!ext.is_event) {
        await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            requestBody: { removeLabelIds: ['UNREAD'] }
        });
        return;
    }
    
    // Get start/end times
    let startISO = ext.start_datetime;
    let endISO = ext.end_datetime;
    
    if (!endISO && startISO) {
        const end = new Date(new Date(startISO).getTime() + 60 * 60 * 1000);
        endISO = end.toISOString();
    }
    
    if (!startISO || !endISO) return;
    
    // Check if already created (by messageId)
    const existingByMsgId = await calendar.events.list({
        calendarId: 'primary',
        privateExtendedProperty: [`gmailMessageId=${messageId}`],
        maxResults: 1,
        singleEvents: true
    });
    
    if ((existingByMsgId.data.items || []).length > 0) {
        await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            requestBody: { 
                addLabelIds: [processedLabel], 
                removeLabelIds: ['UNREAD'] 
            }
        });
        return;
    }
    
    // Build title
    let title = (ext.title && ext.title.toLowerCase() !== 'detected event')
        ? ext.title
        : cleanSubjectForTitle(subject);
    
    if (!title || title.length < 3) {
        title = guessTitleFromText(
            (ocrTexts.join('\n\n') || bodyText)
        ) || cleanSubjectForTitle(subject) || 'Event';
    }
    
    // Prepare event
    const eventResource = {
        summary: title,
        description: ext.description || '',
        location: ext.location || undefined,
        start: { dateTime: startISO, timeZone: tz },
        end: { dateTime: endISO, timeZone: tz },
        extendedProperties: { 
            private: { gmailMessageId: messageId } 
        }
    };
    
    // Check for duplicates by title/time
    const windowStart = new Date(
        new Date(startISO).getTime() - 60 * 60 * 1000
    ).toISOString();
    const windowEnd = new Date(
        new Date(endISO).getTime() + 60 * 60 * 1000
    ).toISOString();
    
    const existing = await calendar.events.list({
        calendarId: 'primary',
        timeMin: windowStart,
        timeMax: windowEnd,
        q: (title || '').slice(0, 100),
        maxResults: 5,
        singleEvents: true
    });
    
    const dup = (existing.data.items || []).find(
        (ev: any) => (ev.summary || '').toLowerCase() === title.toLowerCase()
    );
    
    if (dup) {
        await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            requestBody: { 
                addLabelIds: [processedLabel], 
                removeLabelIds: ['UNREAD'] 
            }
        });
        return;
    }
    
    // Create event
    console.log('Creating event:', JSON.stringify(eventResource, null, 2));
    const created = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: eventResource
    });
    
    console.log('Created event:', created.data.id, created.data.htmlLink);
    
    // Mark as processed
    await gmail.users.messages.modify({
        userId: 'me',
        id: messageId,
        requestBody: { 
            addLabelIds: [processedLabel], 
            removeLabelIds: ['UNREAD'] 
        }
    });
}
