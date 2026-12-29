import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mintflow — Personal Finance",
  description: "Private expense tracking, budgets and savings goals.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
