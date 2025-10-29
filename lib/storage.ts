import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

const TOKENS_PATH = join(process.cwd(), 'tokens.json');
const HISTORY_PATH = join(process.cwd(), 'history.json');

// Token management
export async function readTokens(): Promise<any> {
    if (!existsSync(TOKENS_PATH)) {
        return null;
    }
    try {
        const data = readFileSync(TOKENS_PATH, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading tokens:', error);
        return null;
    }
}

export async function writeTokens(tokens: any): Promise<void> {
    try {
        writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2), 'utf8');
    } catch (error) {
        console.error('Error writing tokens:', error);
        throw error;
    }
}

// History management
export async function readHistory(): Promise<any> {
    if (!existsSync(HISTORY_PATH)) {
        return null;
    }
    try {
        const data = readFileSync(HISTORY_PATH, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading history:', error);
        return null;
    }
}

export async function writeHistory(history: any): Promise<void> {
    try {
        writeFileSync(HISTORY_PATH, JSON.stringify(history, null, 2), 'utf8');
    } catch (error) {
        console.error('Error writing history:', error);
        throw error;
    }
}

// In-memory cache for recently processed messages
const recentlyProcessed = new Set<string>();
const RECENT_MAX = 500;

export function isRecentlyProcessed(messageId: string): boolean {
    return recentlyProcessed.has(messageId);
}

export function markAsProcessed(messageId: string): void {
    recentlyProcessed.add(messageId);
    if (recentlyProcessed.size > RECENT_MAX) {
        const first = recentlyProcessed.values().next().value;
        if (first) {
            recentlyProcessed.delete(first);
        }
    }
}
