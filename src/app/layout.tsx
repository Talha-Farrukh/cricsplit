import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { AppShell } from "@/features/cricsplit/components/app-shell";
import { CricSplitProvider } from "@/features/cricsplit/state/cricsplit-provider";
import { getCricSplitData } from "@/lib/db/storage";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  applicationName: "CricSplit",
  title: "CricSplit",
  description: "Mobile-first PWA for splitting cricket and food payments.",
  appleWebApp: {
    capable: true,
    title: "CricSplit",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-icon.svg", type: "image/svg+xml" }],
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialData = await getCricSplitData();

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ServiceWorkerRegister />
        <CricSplitProvider initialData={initialData}>
          <AppShell>{children}</AppShell>
        </CricSplitProvider>
      </body>
    </html>
  );
}
