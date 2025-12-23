"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  TrendingUp,
  MessageSquare,
  Calendar,
  Building2,
  Users,
  ExternalLink
} from "lucide-react";
import { API_BASE_URL } from '@/lib/config';

interface Investment {
  startup_id: number;
  startup_name: string;
  startup_description: string;
  startup_sector: string;
  startup_maturity: string;
  startup_logo: string;
  investment_date: string;
  conversation_id: number | null;
  founders: {
    name: string;
    role: string;
  }[];
}

export default function InvestorInvestmentsPage() {
  const { token } = useAuth();
  const router = useRouter();
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch investments
  useEffect(() => {
    const fetchInvestments = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/my-investments`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setInvestments(data);
        } else {
          setError('Failed to fetch investments');
        }
      } catch (error) {
        console.error('Error fetching investments:', error);
        setError('Network error occurred');
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchInvestments();
    }
  }, [token]);

  // Navigate to messaging with specific conversation
  const openChat = (conversationId: number) => {
    router.push(`/investor/messaging?conversation=${conversationId}`);
  };

  // Navigate to project details
  const viewProject = (startupId: number) => {
    router.push(`/public/projects/${startupId}`);
  };

  // Get maturity badge style
  const getMaturityBadgeStyle = (maturity: string) => {
    if (!maturity) return { backgroundColor: 'rgb(229, 231, 235)', color: 'rgb(75, 85, 99)' };

    switch (maturity.toLowerCase()) {
      case "seed":
        return { backgroundColor: 'rgb(245, 158, 11)', color: 'white' };
      case "early stage":
        return { backgroundColor: '#F18585', color: 'white' };
      case "growth":
        return { backgroundColor: '#CB90F1', color: 'white' };
      case "mature":
        return { backgroundColor: 'rgb(16, 185, 129)', color: 'white' };
      default:
        return { backgroundColor: 'rgb(229, 231, 235)', color: 'rgb(75, 85, 99)' };
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <ProtectedRoute requiredRole="investor">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-64 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  if (error) {
    return (
      <ProtectedRoute requiredRole="investor">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
            <p className="text-gray-600">{error}</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requiredRole="investor">
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            My Investments
          </h1>
          <p className="text-gray-600 mt-2">
            Track your portfolio and connect with startups.
          </p>
        </div>

        {investments.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50 text-center py-12">
            <CardContent>
              <TrendingUp className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <h2 className="text-xl font-semibold mb-2">No Investments Yet</h2>
              <p className="text-gray-600 mb-6">
                Start investing in promising startups to see them here.
              </p>
              <Button
                onClick={() => router.push('/public/projects/catalog')}
                className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white"
              >
                Explore Projects
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {investments.map((investment) => (
              <Card key={investment.startup_id} className="bg-white/80 backdrop-blur-sm border-gray-200/50 hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={investment.startup_logo} alt={investment.startup_name} />
                        <AvatarFallback className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] text-white">
                          <Building2 className="h-6 w-6" />
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-lg">{investment.startup_name}</CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <Calendar className="h-3 w-3 text-gray-400" />
                          <span className="text-xs text-gray-500">
                            Invested {formatDate(investment.investment_date)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {investment.startup_sector && (
                      <Badge variant="outline" className="border-[#CB90F1] text-[#CB90F1]">
                        {investment.startup_sector}
                      </Badge>
                    )}
                    {investment.startup_maturity && (
                      <Badge style={getMaturityBadgeStyle(investment.startup_maturity)}>
                        {investment.startup_maturity}
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm text-gray-600 line-clamp-3">
                    {investment.startup_description}
                  </p>

                  {investment.founders.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-gray-400" />
                        <span className="text-sm font-medium text-gray-700">Team</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {investment.founders.slice(0, 3).map((founder, index) => (
                          <span key={index} className="text-xs bg-gray-100 px-2 py-1 rounded">
                            {founder.name}
                          </span>
                        ))}
                        {investment.founders.length > 3 && (
                          <span className="text-xs text-gray-500">
                            +{investment.founders.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button
                      onClick={() => viewProject(investment.startup_id)}
                      variant="outline"
                      size="default"
                      className="flex-1 border-gray-200 hover:border-[#CB90F1] hover:text-[#CB90F1]"
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      View
                    </Button>

                    {investment.conversation_id && (
                      <Button
                        onClick={() => openChat(investment.conversation_id!)}
                        size="default"
                        className="flex-1 bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white"
                      >
                        <MessageSquare className="h-3 w-3 mr-1" />
                        Chat
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
