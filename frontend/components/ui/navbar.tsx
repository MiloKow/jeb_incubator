"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";
import { MenuIcon, XIcon, User, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ListItem = ({ className, title, href, children, ...props }: {
  className?: string;
  title: string;
  href: string;
  children: React.ReactNode;
}) => {
  return (
    <li>
      <NavigationMenuLink asChild>
        <Link
          href={href}
          className={cn(
            "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-gray-50 hover:text-gray-900 focus:bg-gray-50 focus:text-gray-900",
            className
          )}
          {...props}
        >
          <div className="text-sm font-medium leading-none">{title}</div>
          <p className="line-clamp-2 text-sm leading-snug text-gray-600">
            {children}
          </p>
        </Link>
      </NavigationMenuLink>
    </li>
  );
};

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { user, isAuthenticated, logout } = useAuth();
  
  // Vérifier si on est sur la page d'accueil
  const isHomePage = pathname === "/";

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Fermer le menu mobile quand on change de page
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  return (
    <motion.nav
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.1 }}
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-700 ${
        scrolled
          ? "bg-white/95 backdrop-blur-lg"
          : ""
      }`}
    >
      <div className="mx-auto px-4 sm:px-6 lg:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo + Nom */}
          <div className="flex items-center space-x-3 cursor-pointer w-[200px]" onClick={() => window.location.href = "/"}>
            <Image
              src="/logo.png"
              alt="Logo"
              width={40}
              height={40}
              className="rounded-lg"
            />
            <span className={`font-bold text-xl transition-colors duration-500 ${
              isHomePage 
                ? (scrolled ? "text-gray-900" : "text-white")
                : "text-gray-900"
            }`}>JEB Incubator</span>
          </div>

          {/* Navigation Desktop - Centré */}
          <div className="hidden md:flex items-center justify-center flex-1">
            <NavigationMenu>
              <NavigationMenuList className="flex items-center space-x-6">

                {isAuthenticated && user?.role !== 'visitor' && (
                  <NavigationMenuItem>
                    <NavigationMenuTrigger className={`bg-transparent transition-colors duration-500 ${
                      isHomePage
                        ? (scrolled 
                            ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                            : "hover:bg-white/10 text-white hover:text-white/90")
                        : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                    }`}>
                      Dashboard
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                        {user?.role === 'founder' && (
                          <>
                            <ListItem href="/startup/dashboard" title="My Dashboard">
                              Overview of your startup
                            </ListItem>
                            <ListItem href="/startup/profile" title="Profile">
                              Manage your startup profile
                            </ListItem>
                            <ListItem href="/startup/messaging" title="Messaging">
                              Communicate with investors
                            </ListItem>
                          </>
                        )}
                        {user?.role === 'investor' && (
                          <>
                            <ListItem href="/investor/dashboard" title="My Dashboard">
                              Overview of your investments
                            </ListItem>
                            <ListItem href="/investor/portfolio" title="Portfolio">
                              Manage your investment portfolio
                            </ListItem>
                            <ListItem href="/investor/messaging" title="Messaging">
                              Communicate with founders
                            </ListItem>
                          </>
                        )}
                        {user?.role === 'admin' && (
                          <>
                            <ListItem href="/admin" title="Admin Dashboard">
                              Admin overview
                            </ListItem>
                            <ListItem href="/admin/user" title="Users">
                              Manage platform users
                            </ListItem>
                            <ListItem href="/admin/project" title="Projects">
                              Project administration
                            </ListItem>
                            <ListItem href="/admin/events" title="Events">
                              Manage events and activities
                            </ListItem>
                          </>
                        )}
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                )}

                {/* Menu Projects */}
                {isAuthenticated && user?.role === 'visitor' ? (
                  <NavigationMenuItem>
                    <Link 
                      href="/public/projects/catalog"
                      className={`px-4 py-2 text-sm font-medium transition-colors duration-500 ${
                        isHomePage
                          ? (scrolled 
                              ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                              : "hover:bg-white/10 text-white hover:text-white/90")
                          : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                      }`}
                    >
                      Projects
                    </Link>
                  </NavigationMenuItem>
                ) : isAuthenticated ? (
                  <NavigationMenuItem>
                    <NavigationMenuTrigger className={`bg-transparent transition-colors duration-500 ${
                      isHomePage
                        ? (scrolled 
                            ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                            : "hover:bg-white/10 text-white hover:text-white/90")
                        : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                    }`}>
                      Projects
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                        <ListItem href="/public/projects/catalog" title="Project Catalog">
                          Discover all projects
                        </ListItem>
                        {user?.role === 'founder' && (
                          <ListItem href="/startup/profile" title="My Projects">
                            Manage your projects
                          </ListItem>
                        )}
                        {user?.role === 'investor' && (
                          <ListItem href="investor/investments" title="Saved Projects">
                            Your saved projects
                          </ListItem>
                        )}
                        {user?.role === 'admin' && (
                          <ListItem href="/admin/project" title="Manage Projects">
                            Admin project management
                          </ListItem>
                        )}
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                ) : null}

                {/* Opportunities menu (tous rôles) */}
                {isAuthenticated && (
                  <NavigationMenuItem>
                    <NavigationMenuTrigger className={`bg-transparent transition-colors duration-500 ${
                      isHomePage
                        ? (scrolled 
                            ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                            : "hover:bg-white/10 text-white hover:text-white/90")
                        : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                    }`}>
                      Opportunities
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                        {user?.role !== 'founder' && (
                          <ListItem href="/public/opportunities" title="Opportunities Catalog">
                            Browse all opportunities
                          </ListItem>
                        )}
                        {isAuthenticated && (
                          <ListItem href={user?.role === 'visitor' ? "/public/applications" : "/startup/applications"} title="View My Applications">
                            See your submitted applications
                          </ListItem>
                        )}
                        {user?.role === 'founder' && (
                          <>
                            <ListItem href="/startup/opportunities" title="Founder Opportunities">
                              Create and browse as founder
                            </ListItem>
                            <ListItem href="/startup/manage-opportunities" title="Manage Opportunities">
                              Review and edit your opportunities
                            </ListItem>
                          </>
                        )}
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                )}

                {/* Menu News */}
                {isAuthenticated && user?.role === 'visitor' ? (
                  <NavigationMenuItem>
                    <Link 
                      href="/public/news"
                      className={`px-4 py-2 text-sm font-medium transition-colors duration-500 ${
                        isHomePage
                          ? (scrolled 
                              ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                              : "hover:bg-white/10 text-white hover:text-white/90")
                          : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                      }`}
                    >
                      News
                    </Link>
                  </NavigationMenuItem>
                ) : isAuthenticated ? (
                  <NavigationMenuItem>
                    <NavigationMenuTrigger className={`bg-transparent transition-colors duration-500 ${
                      isHomePage
                        ? (scrolled 
                            ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                            : "hover:bg-white/10 text-white hover:text-white/90")
                        : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                    }`}>
                      News
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                        <ListItem href="/public/news" title="Latest News">
                          Read the latest updates
                        </ListItem>
                        {user?.role === 'admin' && (
                          <ListItem href="/admin/news" title="Manage News">
                            Create and edit news articles
                          </ListItem>
                        )}
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                ) : null}

                {/* Menu Events - Visible for all authenticated users */}
                {isAuthenticated && (
                  <NavigationMenuItem>
                    <NavigationMenuTrigger className={`bg-transparent transition-colors duration-500 ${
                      isHomePage
                        ? (scrolled 
                            ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                            : "hover:bg-white/10 text-white hover:text-white/90")
                        : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                    }`}>
                      Events
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
                        <ListItem href="/events" title="Events Calendar">
                          View all events in calendar format
                        </ListItem>
                        {user?.role === 'founder' && (
                          <ListItem href="/events" title="My Events">
                            Events relevant to your startup
                          </ListItem>
                        )}
                        {user?.role === 'investor' && (
                          <ListItem href="/events" title="Investor Events">
                            Events for investors and networking
                          </ListItem>
                        )}
                        {user?.role === 'admin' && (
                          <ListItem href="/admin/events" title="Manage Events">
                            Create and manage platform events
                          </ListItem>
                        )}
                      </ul>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                )}

                {/* Menu About - Visible for all authenticated users */}
                {isAuthenticated && (
                  <NavigationMenuItem>
                    <Link 
                      href="/public/about"
                      className={`px-4 py-2 text-sm font-medium transition-colors duration-500 ${
                        isHomePage
                          ? (scrolled 
                              ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                              : "hover:bg-white/10 text-white hover:text-white/90")
                          : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                      }`}
                    >
                      About
                    </Link>
                  </NavigationMenuItem>
                )}

                {/* Boutons pour utilisateurs non authentifiés */}
                {!isAuthenticated && (
                  <>
                    <NavigationMenuItem>
                      <Link 
                        href="/public/projects/catalog"
                        className={`px-4 py-2 text-sm font-medium transition-colors duration-500 ${
                          isHomePage
                            ? (scrolled 
                                ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                                : "hover:bg-white/10 text-white hover:text-white/90")
                            : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                        }`}
                      >
                        Projects
                      </Link>
                    </NavigationMenuItem>
                    <NavigationMenuItem>
                      <Link 
                        href="/public/news"
                        className={`px-4 py-2 text-sm font-medium transition-colors duration-500 ${
                          isHomePage
                            ? (scrolled 
                                ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                                : "hover:bg-white/10 text-white hover:text-white/90")
                            : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                        }`}
                      >
                        News
                      </Link>
                    </NavigationMenuItem>
                    <NavigationMenuItem>
                      <Link 
                        href="/public/opportunities"
                        className={`px-4 py-2 text-sm font-medium transition-colors duration-500 ${
                          isHomePage
                            ? (scrolled 
                                ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                                : "hover:bg-white/10 text-white hover:text-white/90")
                            : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                        }`}
                      >
                        Opportunities
                      </Link>
                    </NavigationMenuItem>
                    <NavigationMenuItem>
                      <Link 
                        href="/events"
                        className={`px-4 py-2 text-sm font-medium transition-colors duration-500 ${
                          isHomePage
                            ? (scrolled 
                                ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                                : "hover:bg-white/10 text-white hover:text-white/90")
                            : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                        }`}
                      >
                        Events
                      </Link>
                    </NavigationMenuItem>
                    <NavigationMenuItem>
                      <Link 
                        href="/public/about"
                        className={`px-4 py-2 text-sm font-medium transition-colors duration-500 ${
                          isHomePage
                            ? (scrolled 
                                ? "hover:bg-gray-100 text-gray-700 hover:text-gray-900" 
                                : "hover:bg-white/10 text-white hover:text-white/90")
                            : "hover:bg-gray-100 text-gray-700 hover:text-gray-900"
                        }`}
                      >
                        About
                      </Link>
                    </NavigationMenuItem>
                  </>
                )}

              </NavigationMenuList>
            </NavigationMenu>
          </div>

          {/* Boutons d'action */}
          <div className="hidden md:flex items-center justify-end w-[200px]">
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user?.profile_image} alt={user?.name} />
                      <AvatarFallback>
                        {user?.name?.charAt(0)?.toUpperCase() || <User className="h-4 w-4" />}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <div className="flex flex-col space-y-1 p-2">
                    <p className="text-sm font-medium leading-none">{user?.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="cursor-pointer">
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="cursor-pointer"
                    onSelect={(event) => {
                      event.preventDefault();
                      logout();
                    }}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center space-x-3">
                <Link href="/login">
                  <Button variant="outline" size="default" className="text-gray-600 border-gray-300" borderRadius="md">
                    Login
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="default" className="bg-[#C174F2] text-white whitespace-nowrap" borderRadius="md">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Menu mobile */}
          <div className="md:hidden flex items-center">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-gray-600"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {mobileMenuOpen ? (
                <XIcon className="h-6 w-6" />
              ) : (
                <MenuIcon className="h-6 w-6" />
              )}
            </Button>
          </div>
        </div>

        {/* Menu mobile déployé */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="md:hidden border-t border-gray-200 bg-white overflow-hidden"
            >
              <div className="px-4 py-4 space-y-3 max-h-[calc(100vh-4rem)] overflow-y-auto">
                {!isAuthenticated && (
                  <>
                    <Link 
                      href="/public/projects/catalog" 
                      className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Projects
                    </Link>
                    <Link 
                      href="/public/news" 
                      className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      News
                    </Link>
                    <Link 
                      href="/public/opportunities" 
                      className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Opportunities
                    </Link>
                    <Link href="/events" className="block px-3 py-2 text-gray-700 hover:bg-gray-50 rounded-md">
                      Events
                    </Link>
                    <Link 
                      href="/public/about" 
                      className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      About
                    </Link>
                  </>
                )}

                {isAuthenticated && user?.role !== 'visitor' && (
                  <>
                    <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Dashboard
                    </div>
                    {user?.role === 'founder' && (
                      <>
                        <Link 
                          href="/startup/dashboard" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          My Dashboard
                        </Link>
                        <Link 
                          href="/startup/profile" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Profile
                        </Link>
                        <Link 
                          href="/startup/opportunities" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Opportunities
                        </Link>
                        <Link 
                          href="/startup/applications" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          My Applications
                        </Link>
                        <Link 
                          href="/startup/manage-opportunities" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Manage Opportunities
                        </Link>
                        <Link 
                          href="/startup/messaging" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Messaging
                        </Link>
                      </>
                    )}
                    
                    {user?.role === 'investor' && (
                      <>
                        <Link 
                          href="/investor/dashboard" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          My Dashboard
                        </Link>
                        <Link 
                          href="/investor/portfolio" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Portfolio
                        </Link>
                        <Link 
                          href="/investor/startups" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Startups
                        </Link>
                        <Link 
                          href="/investor/messaging" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Messaging
                        </Link>
                      </>
                    )}
                    
                    {user?.role === 'admin' && (
                      <>
                        <Link 
                          href="/admin" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Admin Dashboard
                        </Link>
                        <Link 
                          href="/admin/user" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Users
                        </Link>
                        <Link 
                          href="/admin/project" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Projects
                        </Link>
                        <Link 
                          href="/admin/events" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Events
                        </Link>
                        <Link 
                          href="/admin/news" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          News
                        </Link>
                      </>
                    )}

                    {user?.role === 'visitor' ? (
                      <>
                        <Link 
                          href="/public/projects/catalog" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Projects
                        </Link>
                        <Link 
                          href="/public/opportunities" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Opportunities
                        </Link>
                        <Link 
                          href={user?.role === 'visitor' ? "/public/applications" : "/startup/applications"}
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          View My Applications
                        </Link>
                        <Link 
                          href="/public/news" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          News
                        </Link>
                        <Link 
                          href="/public/about" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          About
                        </Link>
                      </>
                    ) : (
                      <>
                        <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-4">
                          Projects
                        </div>
                        <Link 
                          href="/public/projects/catalog" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Project Catalog
                        </Link>
                        {user?.role === 'founder' && (
                          <Link 
                            href="/startup/profile" 
                            className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            My Projects
                          </Link>
                        )}
                        {user?.role === 'investor' && (
                          <Link 
                            href="investor/investments" 
                            className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            Saved Projects
                          </Link>
                        )}

                        <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-4">
                          News
                        </div>
                        <Link 
                          href="/public/news" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Latest News
                        </Link>
                        {user?.role === 'admin' && (
                          <Link 
                            href="/admin/news" 
                            className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            Manage News
                          </Link>
                        )}

                        <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-4">
                          About
                        </div>
                        <Link 
                          href="/public/about" 
                          className="block px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          About JEB Incubator
                        </Link>
                      </>
                    )}
                  </>
                )}

                <div className="pt-4 mt-4 border-t border-gray-200 space-y-3">
                  {isAuthenticated ? (
                    <>
                      <div className="px-4 py-2 text-sm text-gray-600">
                        Signed in as <span className="font-medium">{user?.name}</span>
                      </div>
                      <Link href="/profile" className="block" onClick={() => setMobileMenuOpen(false)}>
                        <Button variant="outline" size="default" className="w-full" borderRadius="md">
                          <User className="w-4 h-4 mr-2" />
                          Profile
                        </Button>
                      </Link>
                      <Button 
                        variant="outline" 
                        size="default" 
                        className="w-full" 
                        borderRadius="md"
                        onClick={() => {
                          logout();
                          setMobileMenuOpen(false);
                        }}
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        Sign Out
                      </Button>
                    </>
                  ) : (
                    <>
                      <Link href="/login" className="block" onClick={() => setMobileMenuOpen(false)}>
                        <Button variant="outline" size="default" className="w-full" borderRadius="md">
                          Login
                        </Button>
                      </Link>
                      <Link href="/register" className="block" onClick={() => setMobileMenuOpen(false)}>
                        <Button size="default" className="w-full bg-[#C174F2] text-white" borderRadius="md">
                          Sign Up
                        </Button>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}
