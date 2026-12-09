import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Frischetheke | Vorbestellen",
  description: "Vorbestellung an der Frischetheke mit flexibler Abholung. Interaktiver Demo-Prototyp ohne echte Bestellungen.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
