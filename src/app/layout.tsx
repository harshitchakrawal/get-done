import type { Metadata } from "next";
import { Patrick_Hand } from "next/font/google";
import AuthGate from "@/components/AuthGate";
import Nav from "@/components/Nav";
import "./globals.css";

// Handwritten font for the whole app (it has one weight: 400)
const patrickHand = Patrick_Hand({
  variable: "--font-hand",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Daily To-Do",
  description: "Plan your tasks day by day",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${patrickHand.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AuthGate>
          <Nav />
          {children}
        </AuthGate>
      </body>
    </html>
  );
}
