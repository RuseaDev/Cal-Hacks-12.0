// lib/event-extract.ts
import * as chrono from "chrono-node";

export type ExtractedEvent = {
  title: string;
  start: Date;
  end?: Date;
  location?: string;
  attendees?: string[]; // emails
  notes?: string;       // free text
};

const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
const locationHints = /(Location|Where|Venue)\s*[:\-]\s*(.+)/i;
const durationHints = /(for|duration)\s*[:\-]?\s*(\d{1,2})\s*(hours?|hrs?|h|minutes?|mins?|m)/i;

export function extractEventFromText(subject: string, bodyText: string, now = new Date()): ExtractedEvent | null {
  const text = `${subject}\n${bodyText}`;

  // 1) Parse date/time (chrono handles "today 3pm", "10/29 14:00", "Fri 9–10am")
  const results = chrono.parse(text, now, { forwardDate: true });
  if (results.length === 0) return null;

  const primary = results[0];
  const start = primary.start?.date();
  if (!start) return null;
  let end = primary.end?.date();

  // If end not parsed, infer via "for 1 hour", etc.
  if (!end) {
    const dur = text.match(durationHints);
    if (dur) {
      const qty = parseInt(dur[2], 10);
      const unit = dur[3].toLowerCase();
      const ms = unit.startsWith("h") ? qty * 60 * 60 * 1000 : qty * 60 * 1000;
      end = new Date(start.getTime() + ms);
    } else {
      // default 1 hour
      end = new Date(start.getTime() + 60 * 60 * 1000);
    }
  }

  // 2) Title heuristic
  let title = subject?.trim() || "New Event";
  // soften noisy prefixes
  title = title.replace(/^(re:|fw:|fwd:)\s*/i, "").trim();

  // 3) Location
  let location: string | undefined;
  const locMatch = text.match(locationHints);
  if (locMatch) location = locMatch[2].trim();

  // 4) Attendees (emails)
  const attendees = Array.from(new Set((text.match(emailRegex) || []).map(s => s.toLowerCase())));

  // 5) Notes
  const notes = bodyText.slice(0, 4000); // keep it reasonable

  return { title, start, end, location, attendees, notes };
}

