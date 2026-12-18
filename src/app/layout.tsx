import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#17120e" },
    { media: "(prefers-color-scheme: light)", color: "#f4ede2" },
  ],
};

export const metadata: Metadata = {
  title: "Mi Ludoteca Personal — Estantería de Juegos de Mesa",
  description:
    "Catálogo personal de juegos de mesa en estantes con datos de BoardGameGeek, control de disponibilidad, ranking de estrellas y manuales.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Mi Ludoteca",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" data-theme="walnut" suppressHydrationWarning>
      <body className="antialiased selection:bg-amber-500/30">{children}</body>
    </html>
  );
}
