import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Ask Through the Quran',
  description: 'Ask any question and find answers from the Quran',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="header">
            <h1>Ask Through the Quran</h1>
            <p className="subtitle">Type a question. We return relevant verses.</p>
          </header>
          <main>{children}</main>
          <footer className="footer">Built for guidance, not fatwa. Verify with scholars.</footer>
        </div>
      </body>
    </html>
  );
}
