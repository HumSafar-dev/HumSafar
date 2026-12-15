import { Anton, Space_Mono } from "next/font/google";
import { AuthProvider } from "@/lib/AuthContext";
import ColdStartNotice from "@/components/ColdStartNotice";
import "./globals.css";

// Clash Display + Satoshi aren't on Google Fonts -- pulled from Fontshare
// via <link> in <head> below. Exposed as plain font-family strings
// ('Clash Display' / 'Satoshi') since next/font can't self-host them.
const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata = {
  title: { default: "HumSafar", template: "%s | HumSafar" },
  description: "Share the ride, split the fare.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link
          href="https://api.fontshare.com/v2/css?f[]=clash-display@600,700&f[]=satoshi@500,700,900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ColdStartNotice />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
