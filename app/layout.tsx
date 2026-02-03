import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import ElectronBridge from "@/components/ElectronBridge";
import SetupGuard from "@/components/Setup/SetupGuard";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
    title: "B.U.D.D.Y.",
    description: "Brainy Utility for Dictation & Data Yield",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className="bg-transparent">
            <body className={`${inter.variable} bg-[#0a0a0f] h-screen w-screen overflow-hidden flex flex-col antialiased selection:bg-cyan-500/30`}>
                <SetupGuard />
                <ElectronBridge />
                {children}
            </body>
        </html>
    );
}
