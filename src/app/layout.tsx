import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Linear System Solver & Visualizer | Team Null",
  description:
    "Interactive Linear System Solver and Visualizer - solve systems of linear equations with Gaussian Elimination, Gauss-Jordan, Matrix Inversion, Jacobi and Gauss-Seidel methods, with step-by-step explanations, convergence charts and error analysis. Numerical Methods project by Team Null, IIUC.",
  keywords: [
    "linear system solver",
    "numerical methods",
    "Gaussian elimination",
    "Gauss-Jordan",
    "matrix inversion",
    "Jacobi",
    "Gauss-Seidel",
    "IIUC",
  ],
  authors: [{ name: "Team Null - IIUC CSE" }],
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster position="top-center" richColors />
        </ThemeProvider>
      </body>
    </html>
  );
}
