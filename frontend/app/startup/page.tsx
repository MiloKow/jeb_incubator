"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function StartupPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to dashboard when accessing /startup
    router.replace("/startup/dashboard");
  }, [router]);

  return null;
}  