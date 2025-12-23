"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/config";
import {
  TrendingUp,
  MessageSquare,
  Search,
  User,
  Plus,
  ArrowRight,
  Building2,
  Users,
  Target
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function InvestorDashboardPage() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [hasInvestorProfile, setHasInvestorProfile] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState({
    portfolio_value: 0,
    investments_count: 0,
    connections_count: 0,
    opportunities_count: 0
  });

  useEffect(() => {
    const checkInvestorProfile = async () => {
      if (!user || !token) return;

      try {
        // Check if user has investor_id and if the profile exists
        if (user.investor_id) {
          const response = await fetch(`API_BASE_URL/investors/${user.investor_id}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          if (response.ok) {
            setHasInvestorProfile(true);
            // Fetch dashboard stats
            await fetchDashboardStats();
          } else {
            setHasInvestorProfile(false);
          }
        } else {
          setHasInvestorProfile(false);
        }
      } catch (error) {
        console.error("Error checking investor profile:", error);
        setHasInvestorProfile(false);
      } finally {
        setLoading(false);
      }
    };

    const fetchDashboardStats = async () => {
      try {
        const response = await fetch(`API_BASE_URL/investor/dashboard-stats`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const stats = await response.json();
          setDashboardStats(stats);
        }
      } catch (error) {
        console.error("Error fetching dashboard stats:", error);
      }
    };

    checkInvestorProfile();
  }, [user, token]);

  // Redirect to profile creation if no profile exists
  useEffect(() => {
    if (!loading && hasInvestorProfile === false) {
      router.push('/investor/profile/create');
    }
  }, [loading, hasInvestorProfile, router]);

  if (loading) {
    return (
      <ProtectedRoute requiredRole="investor">
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-300 rounded w-64 mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-96 mb-8"></div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-white rounded-lg shadow p-6">
                    <div className="h-6 bg-gray-300 rounded w-32 mb-2"></div>
                    <div className="h-4 bg-gray-300 rounded w-full"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (hasInvestorProfile === false) {
    // This will redirect to profile creation, but show loading state
    return (
      <ProtectedRoute requiredRole="investor">
        <div className="min-h-screen bg-gray-50 py-8 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full animate-pulse"></div>
            <p className="text-gray-600">Setting up your investor profile...</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requiredRole="investor">
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">
              Investor Dashboard
            </h1>
            <p className="text-gray-600 mt-2">
              Welcome back, {user?.name}! Manage your investments and discover opportunities.
            </p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="bg-gradient-to-br from-[#F18585]/10 to-[#CB90F1]/10 border-[#F18585]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-lg">
                    <TrendingUp className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Portfolio Value</p>
                    <p className="text-2xl font-bold text-gray-900">€{dashboardStats.portfolio_value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#CB90F1]/10 to-[#F18585]/10 border-[#CB90F1]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#CB90F1] to-[#F18585] rounded-lg">
                    <Building2 className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Investments</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardStats.investments_count}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#F18585]/10 to-[#CB90F1]/10 border-[#F18585]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-lg">
                    <Users className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Connections</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardStats.connections_count}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#CB90F1]/10 to-[#F18585]/10 border-[#CB90F1]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#CB90F1] to-[#F18585] rounded-lg">
                    <Target className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Opportunities</p>
                    <p className="text-2xl font-bold text-gray-900">{dashboardStats.opportunities_count}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Dashboard Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <TrendingUp className="h-5 w-5 mr-2 text-[#F18585]" />
                  Portfolio
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  View and manage your investment portfolio.
                </p>
                <Link href="/investor/portfolio">
                  <Button variant="outline" className="w-full group hover:border-[#F18585] hover:text-[#F18585]">
                    Manage Portfolio
                    <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <Search className="h-5 w-5 mr-2 text-[#CB90F1]" />
                  Discover Startups
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  Discover new startup opportunities and connect with founders.
                </p>
                <Link href="/public/projects/catalog">
                  <Button variant="outline" className="w-full group hover:border-[#CB90F1] hover:text-[#CB90F1]">
                    Browse Startups
                    <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <MessageSquare className="h-5 w-5 mr-2 text-[#F18585]" />
                  Messaging
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  Communicate with founders and other investors.
                </p>
                <Link href="/investor/messaging">
                  <Button variant="outline" className="w-full group hover:border-[#F18585] hover:text-[#F18585]">
                    Open Messages
                    <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <User className="h-5 w-5 mr-2 text-[#CB90F1]" />
                  My Profile
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  Manage your investor profile and preferences.
                </p>
                <Link href="/investor/profile">
                  <Button variant="outline" className="w-full group hover:border-[#CB90F1] hover:text-[#CB90F1]">
                    View Profile
                    <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg">
                  <Building2 className="h-5 w-5 mr-2 text-[#F18585]" />
                  Investments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  Track your current investments and their performance.
                </p>
                <Link href="/investor/investments">
                  <Button variant="outline" className="w-full group hover:border-[#F18585] hover:text-[#F18585]">
                    View Investments
                    <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow border-2 border-dashed border-gray-200 bg-gray-50/50">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-lg text-gray-600">
                  <Plus className="h-5 w-5 mr-2" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-500 mb-4 text-sm">
                  Get started with your first investment or explore opportunities.
                </p>
                <div className="space-y-2">
                  <Link href="/public/projects/catalog">
                    <Button className="w-full bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white">
                      Explore Projects
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#F18585]/20 to-[#CB90F1]/20 rounded-full flex items-center justify-center">
                  <TrendingUp className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Activity Yet</h3>
                <p className="text-gray-600 mb-4">
                  Start exploring startups to see your activity here.
                </p>
                <Link href="/public/projects/catalog">
                  <Button className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white">
                    Browse Startups
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ProtectedRoute>
  );
}
