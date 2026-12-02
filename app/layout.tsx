import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./aiu-tokens.css";
import "./universe.css";          // shared AI Universe identity (vendored from universe-identity)
import "./universe-adapter.css";  // maps the existing --aiu-* tokens to it
import "./globals.css";

export const metadata: Metadata = {
  title: "Jango's Prompt Library",
  description: "Your local AI prompt library",
};

// Applies the saved theme before first paint. The stored value keeps its original format ("dark" | "light");
// "light" selects the shared Paper theme. With nothing stored it follows the OS preference, exactly as before.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||(!t&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.setAttribute("data-theme","paper")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
