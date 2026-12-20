import '@fontsource-variable/inter';
import './globals.css';

export const metadata = {
  title: 'Pay & Play | GTA 6 on Android and Windows PC',
  description: 'Book a PS5 session by the hour and stream Grand Theft Auto VI to your Android phone or Windows PC with Moonlight.',
};

export const viewport = { themeColor: '#171717' };

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
