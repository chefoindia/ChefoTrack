import type { Metadata } from "next";
import { Landing } from "@/components/marketing/landing";
import { SignedInRedirect } from "@/components/pwa";

export const metadata: Metadata = {
  title: { absolute: "ChefoTrack — Field employee tracking & attendance app for Indian businesses" },
  description:
    "Know where your field staff are and when they really work. Live location during duty, check-in with location proof, site visits, route and kilometres, leaves, breaks and reports. Made in Bhubaneswar. Call +91 99381 79834 for a free quotation.",
  keywords: ["field employee tracking", "staff attendance app", "GPS attendance", "employee location tracking India", "field force management Bhubaneswar", "Odisha"],
  openGraph: {
    title: "ChefoTrack — Field employee tracking & attendance",
    description: "Live location during duty, attendance with location proof, routes, leaves and reports. Free quotation: +91 99381 79834.",
    images: [{ url: "/marketing/hero-banner.webp", width: 1024, height: 1024 }],
    type: "website",
  },
};

export default function Home() {
  return (
    <>
      <SignedInRedirect />
      <Landing />
    </>
  );
}
