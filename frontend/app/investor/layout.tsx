"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { 
  Home, 
  MessageSquare, 
  TrendingUp, 
  User,
  ChevronRight 
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarNavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const sidebarNavItems: SidebarNavItem[] = [
  {
    title: "Dashboard",
    href: "/investor/dashboard",
    icon: Home,
    description: "Overview and portfolio insights"
  },
  {
    title: "Messaging", 
    href: "/investor/messaging",
    icon: MessageSquare,
    description: "Connect with startups and founders"
  },
  {
    title: "Investments",
    href: "/investor/investments", 
    icon: TrendingUp,
    description: "Track your portfolio"
  },
  {
    title: "Profile",
    href: "/investor/profile",
    icon: User,
    description: "Manage your investor profile"
  }
];

export default function InvestorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="flex flex-col lg:flex-row">
        {/* Sidebar */}
        <div className="w-full lg:w-80 bg-white/80 backdrop-blur-sm border-r border-gray-200/50 sticky top-0 h-auto lg:h-screen overflow-y-auto">
          <div className="p-4 sm:p-6">
            {/* Header */}
            <div className="mb-6 sm:mb-8">
              <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-[#F18585] to-[#CB90F1] bg-clip-text text-transparent mb-2">
                Investor Hub
              </h1>
              <p className="text-gray-600 text-sm">
                Manage your investments and connections
              </p>
            </div>

            {/* Navigation */}
            <nav className="space-y-2">
              {sidebarNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between w-full p-3 rounded-lg text-left transition-all duration-200 group",
                      isActive
                        ? "bg-gradient-to-r from-[#F18585]/10 to-[#CB90F1]/10 border border-[#CB90F1]/20 text-gray-900"
                        : "hover:bg-gray-50 text-gray-700 hover:text-gray-900 border border-transparent hover:border-gray-200/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "p-2 rounded-md transition-colors",
                        isActive
                          ? "bg-gradient-to-br from-[#F18585] to-[#CB90F1] text-white"
                          : "bg-gray-100 text-gray-600 group-hover:bg-gray-200"
                      )}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-sm">
                          {item.title}
                        </div>
                        <div className={cn(
                          "text-xs transition-colors",
                          isActive ? "text-gray-700" : "text-gray-500"
                        )}>
                          {item.description}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className={cn(
                      "h-4 w-4 transition-all duration-200",
                      isActive
                        ? "text-[#CB90F1] transform rotate-90"
                        : "text-gray-400 group-hover:text-gray-600 group-hover:transform group-hover:translate-x-1"
                    )} />
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}
