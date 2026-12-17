import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mi Ludoteca Digital — Estantería de Juegos de Mesa",
  description:
    "Catálogo personal de juegos de mesa en estantes con datos de BoardGameGeek, control de disponibilidad, ranking de estrellas y manuales.",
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
