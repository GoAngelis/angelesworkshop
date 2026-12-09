// Το Studio έχει δικό του layout, χωρίς το μενού και το footer του site
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
