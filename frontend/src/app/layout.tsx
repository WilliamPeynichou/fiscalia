import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fiscalia — Agent IA Bureaucratie Française",
  description:
    "Agent IA spécialisé en comptabilité, fiscalité, droit notarial, commissariat aux comptes et gestion de copropriété.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
