import type { Metadata } from 'next';
import { Hanken_Grotesk, Newsreader } from 'next/font/google';
import './globals.css';

// Two families (see DESIGN.md). next/font downloads them at build time and serves them from
// this app, so the browser never calls Google.
// Newsreader: headlines, company names and the score numeral (optical sizes on).
const newsreader = Newsreader({
  variable: '--font-newsreader',
  subsets: ['latin'],
  axes: ['opsz'],
  display: 'swap',
});
// Hanken Grotesk: the interface, labels, dates and buttons.
const hanken = Hanken_Grotesk({ variable: '--font-hanken', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Daftar', template: '%s | Daftar' },
  description: 'Daftar keeps your job search in one register: where each application stands, who to chase, and how well you match a job post.',
  applicationName: 'Daftar',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${newsreader.variable} ${hanken.variable}`}>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-anchor focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-on-anchor"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
