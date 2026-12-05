
import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "منصة الوكلاء الذكيين | شركة السياحة والعمرة",
  description:
    "منصة داخلية لإنشاء وإدارة وكلاء الذكاء الاصطناعي وربطهم ببيانات ومستندات الشركة.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body
        className={`${cairo.variable} font-sans bg-[#FAFAF7] text-[#17291F] antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
