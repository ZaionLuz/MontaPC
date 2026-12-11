import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/site-url";
import { Archivo } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "MontaPC: monte seu PC com compatibilidade e frete", template: "%s | MontaPC" },
  applicationName: "MontaPC",
  openGraph: { type: "website", locale: "pt_BR", siteName: "MontaPC" },
  twitter: { card: "summary_large_image" },
  description:
    "Monte seu PC com checagem de compatibilidade e receba a compra pronta: as melhores lojas, já com frete.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#161a24" },
    { media: "(prefers-color-scheme: light)", color: "#f3f5f9" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${archivo.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <a
            href="#conteudo"
            className="bg-accent text-background sr-only z-50 rounded-md px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
          >
            Pular para o conteúdo
          </a>
          <SiteHeader />
          <main id="conteudo" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
