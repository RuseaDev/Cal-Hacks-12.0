export default function HomePage() {
    return (
        <div style={{
            maxWidth: '720px',
            margin: '40px auto',
            padding: '0 20px',
            lineHeight: 1.5
        }}>
            <h1>Flyer2Cal</h1>
            <p>✅ Server running</p>
            <ul>
                <li><a href="/dashboard">Go to Dashboard</a></li>
                <li><a href="/api/debug">View Debug Info</a></li>
            </ul>
        </div>
    );
}
