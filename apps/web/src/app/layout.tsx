import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "JunkDiff — AI pull request reviews", template: "%s · JunkDiff" },
  description: "Automatic pull request summaries and focused feedback, delivered where your team works.",
  icons: { icon: "/brand/favicon.png" }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
