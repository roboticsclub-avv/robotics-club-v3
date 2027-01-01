import { Inter, Orbitron, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/providers/AuthProvider";
import ThemeProvider from "@/providers/ThemeProvider";
import AlertProvider from "@/providers/AlertProvider";
import GlobalBackground from "@/components/GlobalBackground";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://roboticsclubavv.live/"),
  title: {
    default: "Robotics Club | Amrita Vishwa Vidyapeetham, Amaravati",
    template: "%s | Robotics Club AVV",
  },
  description:
    "Robotics and Autonomous Systems Lab at Amrita Vishwa Vidyapeetham, Amaravati Campus — aerial, ground, marine, and assistive robotics research and student hardware lab.",
  keywords: [
    "Robotics Club",
    "Amrita Vishwa Vidyapeetham",
    "AVV Amaravati",
    "Autonomous Robotics",
    "ROS2",
    "Embedded Systems",
  ],
  openGraph: {
    title: "Robotics Club — Amrita Amaravati | Join",
    description:
      "Aerial · Ground · Marine · Assistive Robotics. Explore our lab projects, workshops, and create your account on-site at Amrita Vishwa Vidyapeetham, Amaravati.",
    url: "https://roboticsclubavv.live/",
    type: "website",
    locale: "en_IN",
    siteName: "Robotics Club AVV",
    images: [
      {
        url: "https://roboticsclubavv.live/og-preview.jpg",
        secureUrl: "https://roboticsclubavv.live/og-preview.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Robotics Club — Amrita Vishwa Vidyapeetham, Amaravati",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Robotics Club — Amrita Amaravati | Join",
    description:
      "Aerial · Ground · Marine · Assistive Robotics at Amrita Vishwa Vidyapeetham, Amaravati.",
    images: ["https://roboticsclubavv.live/og-preview.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${orbitron.variable} ${jetbrainsMono.variable} theme-cosmic`}
      suppressHydrationWarning
    >
      <body>
        <AuthProvider>
          <ThemeProvider>
            <AlertProvider>
              <GlobalBackground />
              {children}
            </AlertProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
