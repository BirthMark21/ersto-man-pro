import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast"
import { Providers } from "./Provider";

export const metadata: Metadata = {
  title: "Manyazewal Eshetu Gibi | Ethiopian & International Cuisine",
  description: "Experience a unique fusion of Ethiopian cultural dishes and international favorites at our culinary oasis in the heart of Bole. Enjoy organic ingredients and attentive service in our welcoming atmosphere.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" style={{ fontFamily: "'Times New Roman', Times, serif" }} className="h-full">
      <body
        className="antialiased h-full min-h-screen"
        style={{ fontFamily: "'Times New Roman', Times, serif" }}
      >
       
       <Providers> {children} </Providers>
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 5000,
          }}
        />

      </body>
    </html>
  );
}
