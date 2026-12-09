import Link from "next/link";

// Για διευθύνσεις εκτός γλωσσών (π.χ. /xyz/abc πριν περάσουν από το proxy)
export default function RootNotFound() {
  return (
    <html lang="el">
      <body style={{ fontFamily: "sans-serif", textAlign: "center", padding: 80, background: "#eeebe5" }}>
        <h1 style={{ color: "#4a0304" }}>404</h1>
        <p>
          <Link href="/" style={{ color: "#8c7851" }}>
            Angeles Workshop
          </Link>
        </p>
      </body>
    </html>
  );
}
