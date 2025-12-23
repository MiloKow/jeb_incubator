"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function PublicProjectsPage() {
  const router = useRouter();
  
  useEffect(() => {
    // Redirect to catalog page
    router.replace('/public/projects/catalog');
  }, [router]);
  
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full animate-pulse"></div>
        <p className="text-gray-600">Redirecting to projects catalog...</p>
      </div>
    </div>
  );
}
