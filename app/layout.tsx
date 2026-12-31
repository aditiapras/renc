import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Space_Grotesk, Outfit, Quicksand, Urbanist, Questrial, Poppins } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import "./globals.css";
import { cn } from "@/lib/utils";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConvexClientProvider } from "@/components/providers/convex-provider";

const spaceGroteskHeading = Space_Grotesk({ subsets: ['latin'], variable: '--font-heading' });

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit' });

const quicksand = Quicksand({ subsets: ['latin'], variable: '--font-quicksand' });

const urbanist = Urbanist({ subsets: ['latin'], variable: '--font-urbanist' });

const questrial = Questrial({ variable: '--font-questrial', weight: '400' });

const poppins = Poppins({ subsets: ['latin'], variable: '--font-poppins', weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'] });


const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Planned Dekorasi",
  description:
    "Operations and finance app for a wedding decoration business. Manage events, assets, purchasing, and financial reports in one place.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  const messages = await getMessages();
  return (
    <html
      lang={locale}
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable, spaceGroteskHeading.variable, outfit.variable, quicksand.variable, urbanist.variable, questrial.variable, poppins.variable)}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider locale={locale} messages={messages}>
        <ConvexClientProvider>
          <NuqsAdapter>
            <TooltipProvider delay={75}>
              {children}
            </TooltipProvider>
          </NuqsAdapter>
        </ConvexClientProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
