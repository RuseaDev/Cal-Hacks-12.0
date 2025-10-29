import type { Metadata } from "next";

export const metadata: Metadata = {
  title: 'Flyer2Cal',
  description: 'Automated event extraction from Gmail to Calendar'
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body style={{
        fontFamily: 'system-ui, -apple-system, sans-serif',
        margin: 0,
        padding: 0
      }}>
        {children}
      </body>
    </html>
  );
}
