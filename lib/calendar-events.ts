// lib/calendar-events.ts
import { getCalendarClient } from "./google-calendar";

export async function createCalendarEvent(evt: {
  title: string;
  start: Date;
  end: Date;
  location?: string;
  attendees?: string[];
  notes?: string;
  calendarId?: string; // default 'primary'
}) {
  const calendar = await getCalendarClient();
  const calendarId = evt.calendarId || "primary";

  const resource = {
    summary: evt.title,
    location: evt.location,
    description: evt.notes,
    start: { dateTime: evt.start.toISOString() },
    end: { dateTime: evt.end.toISOString() },
    attendees: (evt.attendees || []).map(e => ({ email: e })),
  };

  const res = await calendar.events.insert({
    calendarId,
    requestBody: resource,
  });

  return res.data; // includes event.id
}

