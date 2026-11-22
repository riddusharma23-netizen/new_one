import "./globals.css";
import SiteChrome from "@/components/SiteChrome";
import PageTransitionShell from "@/components/PageTransitionShell";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <PageTransitionShell>
          <SiteChrome>{children}</SiteChrome>
        </PageTransitionShell>
      </body>
    </html>
  );
}
