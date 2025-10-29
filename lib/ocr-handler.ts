import vision from '@google-cloud/vision';
import mime from 'mime';

let visionClient: any = null;

function getVisionClient() {
    if (!visionClient) {
        visionClient = process.env.VISION_KEY_PATH
            ? new vision.ImageAnnotatorClient({ 
                keyFilename: process.env.VISION_KEY_PATH 
              })
            : new vision.ImageAnnotatorClient();
    }
    return visionClient;
}

// Collect image attachments from Gmail message
export async function collectImageAttachments(gmail: any, message: any): Promise<any[]> {
    const results: any[] = [];
    
    function walk(part: any): void {
        if (!part) return;
        
        const mt = (part.mimeType || '').toLowerCase();
        const isImage = mt.startsWith('image/') || (
            mt === 'application/octet-stream' && 
            part.filename && 
            /\.(jpe?g|png|gif|webp|tiff?)$/i.test(part.filename)
        );
        
        if (isImage && part.body?.attachmentId) {
            results.push({
                id: part.body.attachmentId,
                filename: part.filename || `image.${mime.getExtension(mt) || 'bin'}`,
                mimeType: mt
            });
        }
        
        if (part.parts) {
            part.parts.forEach(walk);
        }
    }
    
    walk(message.payload);
    return results;
}

// Fetch attachment buffer
export async function fetchAttachmentBuffer(gmail: any, messageId: string, attachmentId: string): Promise<Buffer> {
    const att = await gmail.users.messages.attachments.get({
        userId: 'me',
        messageId,
        id: attachmentId
    });
    
    const b64 = att.data.data.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(b64, 'base64');
}

// OCR images
export async function ocrImages(buffers: Buffer[]): Promise<string[]> {
    const client = getVisionClient();
    const texts: string[] = [];
    
    for (const buf of buffers) {
        try {
            const [res] = await client.textDetection({ 
                image: { content: buf } 
            });
            
            const txt = res.fullTextAnnotation?.text || 
                       (res.textAnnotations?.[0]?.description ?? '');
            
            if (txt && txt.trim()) {
                texts.push(txt.trim());
            }
        } catch (error: any) {
            console.error('OCR error for image:', error.message);
        }
    }
    
    return texts;
}
