"use client";

import dynamic from "next/dynamic";

const TopicsApp = dynamic(() => import("@/components/TopicsApp"), { ssr: false });

export default function TopicsPage() {
  return <TopicsApp />;
}
