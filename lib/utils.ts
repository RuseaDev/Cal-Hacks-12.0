import { htmlToText } from 'html-to-text';
import { fromZonedTime } from 'date-fns-tz';

// Strip code fences from LLM output
export function stripCodeFences(s: string): string {
    if (!s) return s;
    const m = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
    return m ? m[1].trim() : s.trim();
}

// Decode Gmail base64url
export function decodeBase64Url(s: string): string {
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(b64, 'base64').toString('utf8');
}

// Extract text from Gmail MIME payload
export function extractTextFromPayload(payload: any): string {
    let text = '';
    
    function walk(part: any): void {
        if (!part) return;
        
        if (part.mimeType === 'text/plain' && part.body?.data) {
            text += '\n' + decodeBase64Url(part.body.data);
        } else if (part.mimeType === 'text/html' && part.body?.data) {
            const html = decodeBase64Url(part.body.data);
            const plain = htmlToText(html, {
                wordwrap: false,
                selectors: [{ 
                    selector: 'a', 
                    options: { hideLinkHrefIfSameAsText: true } 
                }]
            });
            text += '\n' + plain;
        }
        
        if (part.parts) {
            part.parts.forEach(walk);
        }
    }
    
    walk(payload);
    return text.trim();
}

// Clean email subject for title
export function cleanSubjectForTitle(subject: string): string {
    return (subject || '')
        .replace(/^\s*(re|fwd?):\s*/i, '')
        .trim()
        .slice(0, 140);
}

// Guess title from OCR/body text
export function guessTitleFromText(txt: string): string | null {
    if (!txt) return null;
    
    const lines = txt
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(Boolean);
    
    const headline = lines.find(
        l => l.length >= 6 && 
             l.length <= 70 && 
             /[A-Z]/.test(l) && 
             !l.endsWith(':')
    );
    
    return (headline || lines[0] || '').slice(0, 140) || null;
}

// Parse time range like "3-4pm" on a date
export function parseTimeRangeOnDate(text: string, dateISO: string, tz: string): { startISO: string; endISO: string } | null {
    if (!text || !dateISO) return null;
    
    const m = text.match(
        /\b(\d{1,2}(?::\d{2})?)\s*(am|pm)?\s*[-–]\s*(\d{1,2}(?::\d{2})?)\s*(am|pm)?\b/i
    );
    if (!m) return null;
    
    const base = new Date(dateISO);
    const Y = base.getFullYear();
    const M = base.getMonth();
    const D = base.getDate();
    
    function toHM(s: string): { h: number; m: number } {
        const [h, mm] = s.split(':');
        return { h: parseInt(h, 10), m: mm ? parseInt(mm, 10) : 0 };
    }
    
    const sHM = toHM(m[1]);
    const eHM = toHM(m[3]);
    const sMer = (m[2] || '').toLowerCase();
    const eMer = (m[4] || '').toLowerCase();
    
    function to24({ h, m }: { h: number; m: number }, meridian: string, inheritFrom: string): { H: number; m: number } {
        let mer = meridian || inheritFrom || '';
        let H = h % 12;
        if (mer === 'pm') H += 12;
        if (!meridian && !inheritFrom) {
            if (h >= 1 && h <= 7) H = (h % 12) + 12;
        }
        return { H, m };
    }
    
    const s24 = to24(sHM, sMer, eMer);
    const e24 = to24(eHM, eMer, sMer);
    
    const startLocal = new Date(Y, M, D, s24.H, s24.m, 0, 0);
    const endLocal = new Date(Y, M, D, e24.H, e24.m, 0, 0);
    
    const startISO = fromZonedTime(startLocal, tz).toISOString();
    const endISO = fromZonedTime(endLocal, tz).toISOString();
    
    return { startISO, endISO };
}
