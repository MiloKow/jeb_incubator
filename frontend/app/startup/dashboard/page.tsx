"use client";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Eye, 
  Globe, 
  Share2, 
  TrendingUp, 
  MessageSquare, 
  ExternalLink, 
  ArrowUpRight,
  Users,
  Target,
  Building2,
  Plus,
  ArrowRight,
  User,
  BarChart3
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { API_BASE_URL } from '@/lib/config';

interface Startup {
  id: number;
  name: string;
  description?: string;
  sector?: string;
  maturity?: string;
  is_featured: boolean;
  project_status?: string;
  created_at: string;
  view_count: number;
  website_view_count: number;
  social_view_count: number;
  email: string;
  founders?: Array<{
    name: string;
    email?: string;
    role?: string;
  }>;
}

interface Message {
  id: number;
  content: string;
  created_at: string;
  sender_name: string;
  conversation_id: number;
}

interface Conversation {
  id: number;
  participant_name: string;
  last_message?: string;
  last_message_date?: string;
  unread_count: number;
}

// Interface for the raw API response from the backend
interface ConversationApiResponse {
  id: number;
  startup_name?: string;
  investor_name?: string;
  last_message?: string;
  last_message_at?: string;
  unread_count?: number;
}

// Animated counter component
function AnimatedCounter({ value, duration = 2000 }: { value: number; duration?: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      
      setCount(Math.floor(progress * value));
      
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  return <span>{count.toLocaleString()}</span>;
}

// KPI Tooltip component
function KPITooltip({ children, kpi }: { children: React.ReactNode; kpi: number }) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="relative inline-block">
      <div
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        className="cursor-help"
      >
        {children}
      </div>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 z-50"
        >
          <div className="bg-white text-gray-900 text-xs rounded-lg px-3 py-2 shadow-md border border-gray-200">
            <div className="text-center">
              <div className="font-semibold mb-1 text-gray-900">KPI Formula</div>
              <div className="text-gray-700">
                KPI = (social_media + website_url) / click_project - 1
              </div>
              <div className="text-xs text-gray-500 mt-1">
                Current: {kpi}
              </div>
            </div>
            {/* Arrow pointing down */}
            <div className="absolute top-full left-1/2 transform -translate-x-1/2">
              <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-white"></div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default function StartupDashboardPage() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [startups, setStartups] = useState<Startup[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  // Calculate total stats
  const totalStats = startups.reduce(
    (acc, startup) => ({
      totalViews: acc.totalViews + (startup.view_count || 0),
      websiteViews: acc.websiteViews + (startup.website_view_count || 0),
      socialViews: acc.socialViews + (startup.social_view_count || 0),
    }),
    { totalViews: 0, websiteViews: 0, socialViews: 0 }
  );

  // Calculate KPI and get top 5 projects
  // KPI = (social_media + website_url) / click_project - 1
  const topProjects = startups
    .map(startup => {
      const socialMedia = startup.social_view_count || 0;
      const websiteUrl = startup.website_view_count || 0;
      const clickProject = startup.view_count || 0;
      
      // Avoid division by zero, if no project clicks, set KPI to -1
      const kpi = clickProject > 0 
        ? ((socialMedia + websiteUrl) / clickProject) - 1
        : -1;
        
      return {
        ...startup,
        kpi: Math.round(kpi * 100) / 100 // Round to 2 decimal places
      };
    })
    .sort((a, b) => b.kpi - a.kpi)
    .slice(0, 5);

  const fetchStartups = useCallback(async () => {
    try {
      setStatsLoading(true);
      const response = await fetch(`${API_BASE_URL}/startups`);
      if (!response.ok) throw new Error(`Failed to fetch startups`);
      
      const data = await response.json();
      const userStartups = data.filter((startup: Startup) => 
        startup.email === user?.email || startup.founders?.some(f => f.email === user?.email)
      );
      
      setStartups(userStartups);
    } catch (err) {
      console.error("Error fetching startups:", err);
    } finally {
      setStatsLoading(false);
    }
  }, [user]);

  const fetchMessages = useCallback(async () => {
    if (!token) return;
    
    try {
      // Fetch recent messages
      const messagesResponse = await fetch(`${API_BASE_URL}/messages/recent`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (messagesResponse.ok) {
        const messagesData = await messagesResponse.json();
        setMessages(messagesData.slice(0, 3)); // Get last 3 messages
      }
      
      // Fetch conversations
      const conversationsResponse = await fetch(`${API_BASE_URL}/conversations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (conversationsResponse.ok) {
        const conversationsData = await conversationsResponse.json();
        // Mapper les données de l'API vers le format attendu par le frontend
        const mappedConversations = conversationsData.map((conv: ConversationApiResponse) => ({
          id: conv.id,
          participant_name: conv.investor_name || conv.startup_name || 'Unknown',
          last_message: conv.last_message,
          last_message_date: conv.last_message_at,
          unread_count: conv.unread_count || 0
        }));
        setConversations(mappedConversations.slice(0, 3)); // Get last 3 conversations
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      fetchStartups();
      fetchMessages();
      setLoading(false);
    }
  }, [user, fetchStartups, fetchMessages]);

  if (loading) {
    return (
      <ProtectedRoute requiredRole="founder">
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-purple-50 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#C174F2] to-[#CB90F1] rounded-full animate-pulse"></div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Loading dashboard...</h3>
            <p className="text-gray-600">Please wait.</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requiredRole="founder">
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-8"
          >
            <h1 className="text-3xl font-bold text-gray-900">
              Startup Dashboard
            </h1>
            <p className="text-gray-600 mt-2">
              Welcome back, {user?.name}! Manage your startups and track their performance.
            </p>
          </motion.div>

          {/* Quick Stats */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
          >
            <Card className="bg-gradient-to-br from-[#F18585]/10 to-[#CB90F1]/10 border-[#F18585]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-lg">
                    <Building2 className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">My Startups</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {statsLoading ? (
                        <div className="w-12 h-6 bg-gray-200 animate-pulse rounded"></div>
                      ) : (
                        startups.length
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#CB90F1]/10 to-[#F18585]/10 border-[#CB90F1]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#CB90F1] to-[#F18585] rounded-lg">
                    <Eye className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Views</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {statsLoading ? (
                        <div className="w-12 h-6 bg-gray-200 animate-pulse rounded"></div>
                      ) : (
                        <AnimatedCounter value={totalStats.totalViews} />
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#F18585]/10 to-[#CB90F1]/10 border-[#F18585]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-lg">
                    <Globe className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Website Clicks</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {statsLoading ? (
                        <div className="w-12 h-6 bg-gray-200 animate-pulse rounded"></div>
                      ) : (
                        <AnimatedCounter value={totalStats.websiteViews} />
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#CB90F1]/10 to-[#F18585]/10 border-[#CB90F1]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#CB90F1] to-[#F18585] rounded-lg">
                    <MessageSquare className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Conversations</p>
                    <p className="text-2xl font-bold text-gray-900">{conversations.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>


          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Top Projects */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <Card className="h-fit">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-[#F18585]" />
                    Top Performing Projects
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {topProjects.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#F18585]/20 to-[#CB90F1]/20 rounded-full flex items-center justify-center">
                        <Building2 className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No Projects Yet</h3>
                      <p className="text-gray-600 mb-4">Create your first startup project to get started.</p>
                      <Link href="/startup/create">
                        <Button className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white">
                          Create Your First Project
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {topProjects.map((project, index) => (
                        <motion.div
                          key={project.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: index * 0.1 }}
                          className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:shadow-md transition-all duration-300 cursor-pointer"
                          onClick={() => router.push(`/startup/projects/${project.id}`)}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-gray-900 truncate">{project.name}</h4>
                              <KPITooltip kpi={project.kpi}>
                                <div className="flex items-center gap-1 text-[#F18585] font-medium text-sm">
                                  <ArrowUpRight className="h-3 w-3" />
                                  {project.kpi}
                                </div>
                              </KPITooltip>
                            </div>
                            <p className="text-sm text-gray-600 mb-2 line-clamp-1">{project.description}</p>
                            <div className="flex gap-2">
                              {project.sector && (
                                <Badge variant="secondary" className="text-xs">{project.sector}</Badge>
                              )}
                              {project.maturity && (
                                <Badge variant="outline" className="text-xs">{project.maturity}</Badge>
                              )}
                            </div>
                          </div>
                          <div className="text-right text-sm text-gray-500 ml-4">
                            <div>#{index + 1}</div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Messages/Conversations */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <Card className="h-fit">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5 text-[#F18585]" />
                      Recent Messages
                    </div>
                    <Link href="/startup/messaging">
                      <Button variant="ghost" className="text-[#F18585] hover:text-[#F18585]/80 h-8 px-3 text-sm">
                        View All
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </Button>
                    </Link>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {messages.length === 0 && conversations.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#F18585]/20 to-[#CB90F1]/20 rounded-full flex items-center justify-center">
                        <MessageSquare className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">No Messages Yet</h3>
                      <p className="text-gray-600 mb-4">Start conversations with investors and partners</p>
                      <Link href="/startup/messaging">
                        <Button className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white">
                          Open Messages
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Recent Messages */}
                      {messages.slice(0, 2).map((message, index) => (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: index * 0.1 }}
                          className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:shadow-sm transition-all duration-300 cursor-pointer"
                          onClick={() => router.push(`/startup/messaging?conversation=${message.conversation_id}`)}
                        >
                          <div className="w-8 h-8 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-medium text-sm">
                              {message.sender_name?.charAt(0)?.toUpperCase() || '?'}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-medium text-sm text-gray-900">{message.sender_name}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(message.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <p className="text-sm text-gray-600 line-clamp-2">{message.content}</p>
                          </div>
                        </motion.div>
                      ))}
                      
                      {/* Recent Conversations */}
                      {conversations.slice(0, 3 - messages.length).map((conv, index) => (
                        <motion.div
                          key={conv.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: (messages.length + index) * 0.1 }}
                          className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:shadow-sm transition-all duration-300 cursor-pointer"
                          onClick={() => router.push(`/startup/messaging?conversation=${conv.id}`)}
                        >
                          <div className="w-8 h-8 bg-gradient-to-br from-[#CB90F1] to-[#F18585] rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-medium text-sm">
                              {conv.participant_name?.charAt(0)?.toUpperCase() || '?'}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <p className="font-medium text-sm text-gray-900">{conv.participant_name}</p>
                              {conv.unread_count > 0 && (
                                <Badge className="bg-[#F18585] text-white text-xs">{conv.unread_count}</Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 line-clamp-1">
                              {conv.last_message || "No messages yet"}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="mt-8"
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5 text-[#F18585]" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Link href="/startup/create">
                    <Button className="w-full bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white">
                      <Plus className="h-4 w-4 mr-2" />
                      Create New Project
                    </Button>
                  </Link>
                  <Link href="/startup/profile">
                    <Button variant="outline" className="w-full border-[#F18585] text-[#F18585] hover:bg-[#F18585]/10">
                      <User className="h-4 w-4 mr-2" />
                      Manage Profile
                    </Button>
                  </Link>
                  <Link href="/startup/opportunities">
                    <Button variant="outline" className="w-full border-[#CB90F1] text-[#CB90F1] hover:bg-[#CB90F1]/10">
                      <Target className="h-4 w-4 mr-2" />
                      Explore Opportunities
                    </Button>
                  </Link>
                  <Link href="/startup/messaging">
                    <Button variant="outline" className="w-full border-[#F18585] text-[#F18585] hover:bg-[#F18585]/10">
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Open Messages
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </motion.div>

        </div>
      </div>
    </ProtectedRoute>
  );
}
