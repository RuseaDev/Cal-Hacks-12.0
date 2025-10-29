// lib/google-calendar.ts
import { google } from "googleapis";
import { OAuth2Client } from "google-auth-library";
import { getOAuthClient } from "./oauth-core";

export async function getCalendarClient() {
  const auth: OAuth2Client = await getOAuthClient();
  return google.calendar({ version: "v3", auth });
}

