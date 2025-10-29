// lib/oauth-core.ts
import { google } from "googleapis";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

const TOKEN_DIR = join(process.cwd(), "tokens.json");
const HISTORY_DIR = join(process.cwd(), "history.json");

export async function getOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI!;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("Missing GOOGLE_* envs");
  }

  // Read tokens from tokens.json
  if (!existsSync(TOKEN_DIR)) {
    throw new Error("No OAuth tokens found. Complete OAuth flow first.");
  }

  const tokens = JSON.parse(readFileSync(TOKEN_DIR, "utf8"));
  const oAuth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  oAuth2Client.setCredentials(tokens);

  // Handle token refresh
  oAuth2Client.on("tokens", (newTokens) => {
    const merged = { ...tokens, ...newTokens };
    writeFileSync(TOKEN_DIR, JSON.stringify(merged, null, 2), "utf8");
  });

  return oAuth2Client;
}

