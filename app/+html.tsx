import { ScrollViewStyleReset } from "expo-router/html";
import { type PropsWithChildren } from "react";

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />

        {/* PWA Primary Meta Tags */}
        <title>VestApp CRM</title>
        <meta
          name="description"
          content="CRM Comercial Inmobiliario y WhatsApp Gateway"
        />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#7c3aed" />

        {/* iOS Safari PWA / Add to Home Screen */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="VestApp CRM" />
        <link rel="apple-touch-icon" href="/icon.png" />

        {/* Icons */}
        <link rel="icon" type="image/png" href="/icon.png" />

        {/* Reset styles for web */}
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: customWebStyles }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const customWebStyles = `
html, body, #root {
  height: 100%;
  width: 100%;
  margin: 0;
  padding: 0;
  background-color: #020617;
  overflow: hidden;
}
body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
`;
