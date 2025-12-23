"use client";

import { usePathname } from "next/navigation";

interface MainWrapperProps {
  children: React.ReactNode;
}

export function MainWrapper({ children }: MainWrapperProps) {
  const pathname = usePathname();
  
  // La page d'accueil est "/" - navbar en superposition
  // Toutes les autres pages - navbar à la suite
  const isHomePage = pathname === "/";
  
  return (
    <main className={isHomePage ? "" : "pt-16"}>
      {children}
    </main>
  );
}
