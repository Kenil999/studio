import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Text2PDF',
  description: 'Transform your text into premium academic documents.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,400;0,600;1,400;1,600&family=Source+Sans+3:wght@400;600;700&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased bg-[#0D0D0D] text-[#E5E5E5]">{children}</body>
    </html>
  );
}
