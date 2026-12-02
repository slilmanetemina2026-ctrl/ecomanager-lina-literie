import type { Metadata } from "next";
// @ts-ignore
import "./globals.css";
import { I18nProvider } from "@/lib/i18n";
export const metadata: Metadata = {
  title: "EcoManager - OMS & WMS E-commerce",
  description: "Gestion des commandes, stock au dispatch, livreurs et retours",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}