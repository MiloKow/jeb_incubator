"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Home, 
  MessageSquare, 
  Target, 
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
    href: "/startup/dashboard",
    icon: Home,
    description: "Overview and main workspace"
  },
  {
    title: "Messaging", 
    href: "/startup/messaging",
    icon: MessageSquare,
    description: "Connect with investors and partners"
  },
  {
    title: "Opportunities",
    href: "/startup/opportunities", 
    icon: Target,
    description: "Explore funding opportunities"
  },
  {
    title: "Profile",
    href: "/startup/profile",
    icon: User,
    description: "Manage your startup profile"
  }
];

export default function StartupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading } = useAuth();

  // Check if user has founder profile, redirect to create if not
  useEffect(() => {
    // Don't redirect if still loading or already on create page
    if (isLoading || pathname === '/startup/profile/create') {
      return;
    }

    // If user is authenticated but doesn't have founder_id, redirect to create profile
    if (user && !user.founder_id) {
      router.push('/startup/profile/create');
    }
  }, [user, isLoading, pathname, router]);

  // Don't show sidebar if user doesn't have founder_id
  const showSidebar = user && user.founder_id;

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="flex flex-col lg:flex-row">
        {/* Sidebar - only show if user has founder profile */}
        {showSidebar && (
          <div className="w-full lg:w-80 bg-white/80 backdrop-blur-sm border-r border-gray-200/50 sticky top-0 h-auto lg:h-screen overflow-y-auto">
          <div className="p-4 sm:p-6">
            {/* Header */}
            <div className="mb-6 sm:mb-8">
              <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-[#F18585] to-[#CB90F1] bg-clip-text text-transparent mb-2">
                Startup Hub
              </h1>
              <p className="text-gray-600 text-sm">
                Manage your startup journey and growth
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
        )}

        {/* Main Content */}
        <div className="flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}