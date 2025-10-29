import { readTokens } from '@/lib/storage';

export default async function DashboardPage() {
    const tokens = await readTokens();
    const hasTokens = !!tokens;
    
    return (
        <div style={{
            fontFamily: 'system-ui',
            maxWidth: '720px',
            margin: '40px auto',
            padding: '0 20px',
            lineHeight: 1.5
        }}>
            <h1>Flyer2Cal Dashboard</h1>
            <p>Status: {hasTokens ? 'Authorized ✅' : 'Not authorized ❌'}</p>
            <p>Public URL: {process.env.BASE_URL || '(set BASE_URL in .env.local)'}</p>
            
            <form action="/api/watch" method="post" style={{ marginTop: '16px' }}>
                <button 
                    type="submit" 
                    style={{
                        padding: '10px 16px',
                        fontSize: '16px',
                        cursor: 'pointer',
                        backgroundColor: '#0070f3',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px'
                    }}
                >
                    Start / Renew Gmail Watch
                </button>
            </form>
            
            <p style={{ marginTop: '16px' }}>
                <a href="/api/auth">Re-authorize</a>
            </p>
        </div>
    );
}
