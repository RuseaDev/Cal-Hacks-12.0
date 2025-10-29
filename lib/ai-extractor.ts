import Anthropic from '@anthropic-ai/sdk';
import * as chrono from 'chrono-node';
import { stripCodeFences, parseTimeRangeOnDate } from './utils';

let claudeClient: Anthropic | null = null;

function getClaudeClient(): Anthropic {
    if (!claudeClient) {
        claudeClient = new Anthropic({ 
            apiKey: process.env.CLAUDE_API_KEY 
        });
    }
    return claudeClient;
}

const EVENT_SCHEMA_JSON = `{
    "is_event": true,
    "title": "String",
    "start_datetime": "ISO8601 string with timezone or null",
    "end_datetime": "ISO8601 string with timezone or null",
    "all_day": false,
    "location": "String or null",
    "description": "String",
    "organizer": { "name": "String or null", "email": "String or null" },
    "food_provided": "yes | no | unknown",
    "rsvp_required": "yes | no | unknown",
    "ticket_link": "String or null",
    "confidence": 0.0,
    "notes": "String"
}`;

// Extract event with AI
export async function extractEventJSONWithAI(combinedText: string, emailDateString: string, tz: string): Promise<any> {
    const client = getClaudeClient();
    
    const systemPrompt = `
You are an information extraction assistant.
Return ONLY a JSON object that EXACTLY matches this schema:
${EVENT_SCHEMA_JSON}
Rules:
- Prefer explicit titles from the content; otherwise use the email subject.
- If a time range like "3-4" is present with only one am/pm, apply it to both ends.
- Assume the timezone is ${tz} unless the text clearly says otherwise.
- Use ISO-8601 with timezone info when possible; otherwise return naive and lower confidence.
- No code fences, no extra commentary. Only JSON.
    `.trim();
    
    const userPrompt = `
EMAIL + OCR TEXT:
---
${combinedText}
---
"Now" = ${emailDateString}
Timezone to assume = ${tz}
Return ONLY JSON.
    `.trim();
    
    async function withRetry(fn: () => Promise<any>, attempts: number = 3): Promise<any> {
        let delay = 1200;
        for (let i = 0; i < attempts; i++) {
            try {
                return await fn();
            } catch (e: any) {
                const status = e?.status || e?.code;
                if ((status === 429 || status === 'insufficient_quota') && i < attempts - 1) {
                    await new Promise(r => setTimeout(r, delay));
                    delay *= 2;
                    continue;
                }
                throw e;
            }
        }
    }
    
    try {
        const resp = await withRetry(() => 
            client.messages.create({
                model: 'claude-sonnet-4-5-20250929',
                max_tokens: 1000,
                temperature: 0,
                system: systemPrompt,
                messages: [
                    { role: 'user', content: userPrompt }
                ]
            })
        );
        
        const text = (resp.content[0].type === 'text' ? resp.content[0].text : '').trim();
        return JSON.parse(stripCodeFences(text));
    } catch (e: any) {
        console.error('LLM error:', e?.status || e?.code, e?.message);
        return { 
            is_event: false, 
            confidence: 0.0, 
            notes: 'LLM unavailable or invalid JSON' 
        };
    }
}

// Fallback parser
export function naiveFallbackParse(text: string, refDateISO: string, tz: string): any {
    const dMatch = text.match(
        /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2}\b/i
    );
    
    let dateISO: string | null = null;
    if (dMatch) {
        const p = chrono.parse(dMatch[0])[0];
        if (p?.start) dateISO = p.start.date().toISOString();
    } else {
        const rel = chrono.parse(text, new Date(refDateISO))[0];
        if (rel?.start) dateISO = rel.start.date().toISOString();
    }
    
    if (!dateISO) return null;
    
    const range = parseTimeRangeOnDate(text, dateISO, tz);
    if (!range) return null;
    
    return {
        is_event: true,
        title: null,
        start_datetime: range.startISO,
        end_datetime: range.endISO,
        all_day: false,
        location: null,
        description: 'Parsed by fallback',
        organizer: { name: null, email: null },
        food_provided: 'unknown',
        rsvp_required: 'unknown',
        ticket_link: null,
        confidence: 0.7,
        notes: 'Fallback time-range'
    };
}
