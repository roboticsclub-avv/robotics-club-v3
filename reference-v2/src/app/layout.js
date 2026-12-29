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
  metadataBase: new URL("https://roboticsclub-avv.github.io/robotics-club-v3/"),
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
    title: "Robotics Club | Amrita Vishwa Vidyapeetham, Amaravati",
    description:
      "Aerial, ground, marine, and assistive robotics engineering at Amrita Vishwa Vidyapeetham, Amaravati Campus.",
    type: "website",
    locale: "en_IN",
    siteName: "Robotics Club AVV",
    images: [
      {
        url: "media/logo.png",
        width: 512,
        height: 512,
        alt: "Robotics Club AVV Emblem",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Robotics Club | Amrita Vishwa Vidyapeetham, Amaravati",
    description:
      "Robotics and Autonomous Systems Lab at Amrita Vishwa Vidyapeetham, Amaravati.",
    images: ["media/logo.png"],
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
