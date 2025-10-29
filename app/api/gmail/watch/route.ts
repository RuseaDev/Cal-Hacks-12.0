// app/api/gmail/watch/route.ts
import { NextResponse } from "next/server";
import { getGmailClient } from "@/lib/google-auth";
import { writeHistory } from "@/lib/storage";

export const runtime = "nodejs"; // ensure Node runtime (not edge)

export async function POST() {
  try {
    const topicName = process.env.TOPIC_NAME; // must be full resource name
    if (!topicName) {
      return NextResponse.json(
        { error: "Missing TOPIC_NAME (expected full: projects/<id>/topics/<name>)" },
        { status: 500 }
      );
    }

    const gmail = await getGmailClient(); // must include gmail.modify scope

    const resp = await gmail.users.watch({
      userId: "me",
      requestBody: {
        topicName,
        labelIds: ["INBOX"], // optional filter
        labelFilterAction: "include",
      },
    });

    const historyId = resp.data.historyId ? String(resp.data.historyId) : undefined;
    const expirationIso = resp.data.expiration
      ? new Date(Number(resp.data.expiration)).toISOString()
      : undefined;

    if (historyId) {
      await writeHistory({ lastHistoryId: historyId });
    }

    return NextResponse.json({
      ok: true,
      message: "Watch started",
      historyId,
      expiration: expirationIso,
      raw: resp.data,
    });
  } catch (err: any) {
    const msg = String(err?.message || err);
    let hint: string | undefined;

    if (msg.includes("User not authorized")) {
      hint =
        "Check gmail.modify scope on your OAuth token, Pub/Sub topic IAM (gmail-api-push@system.gserviceaccount.com as roles/pubsub.publisher), and that the topic project matches the OAuth project.";
    }

    return NextResponse.json({ ok: false, error: msg, hint }, { status: 500 });
  }
}

