"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { API_BASE_URL } from "@/lib/config";
import {
  ArrowLeft,
  Eye,
  Globe,
  Share2,
  TrendingUp,
  Users,
  Calendar,
  ExternalLink,
  BarChart3,
  Building2,
  Mail,
  Star,
  MapPin,
  User,
  X
} from "lucide-react";
import Link from "next/link";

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
  website_url?: string;
  social_media_url?: string;
  phone?: string;
  address?: string;
  legal_status?: string;
  needs?: string;
  founders?: Array<{
    id: number;
    name: string;
    email?: string;
    role?: string;
    bio?: string;
    linkedin_url?: string;
    profile_image?: string;
  }>;
}

// Type for founder details
type Founder = NonNullable<Startup['founders']>[0];

export default function ProjectManagementPage() {
  const params = useParams();
  const router = useRouter();
  const { token } = useAuth();

  const projectId = params?.id as string;

  const [project, setProject] = useState<Startup | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // État pour le modal de détails du founder
  const [selectedFounder, setSelectedFounder] = useState<Founder | null>(null);
  const [isFounderDialogOpen, setIsFounderDialogOpen] = useState(false);

  // Calculate KPI
  const calculateKPI = (project: Startup) => {
    const socialMedia = project.social_view_count || 0;
    const websiteUrl = project.website_view_count || 0;
    const clickProject = project.view_count || 0;

    const kpi = clickProject > 0
      ? ((socialMedia + websiteUrl) / clickProject) - 1
      : -1;

    return Math.round(kpi * 100) / 100;
  };

  // Function to open founder modal
  const openFounderModal = (founder: Founder) => {
    setSelectedFounder(founder);
    setIsFounderDialogOpen(true);
  };

  // Function to close founder modal
  const closeFounderModal = () => {
    setSelectedFounder(null);
    setIsFounderDialogOpen(false);
  };

  // Fetch project details
  const fetchProject = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}/startups/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Project not found');
        }
        throw new Error('Failed to fetch project details');
      }

      const data = await response.json();
      setProject(data);
    } catch (err) {
      console.error('Error fetching project:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => {
    if (projectId && token) {
      fetchProject();
    }
  }, [projectId, token, fetchProject]);

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadgeStyle = (status: string) => {
    if (!status) return { backgroundColor: 'rgb(229, 231, 235)', color: 'rgb(75, 85, 99)' };

    switch (status.toLowerCase()) {
      case "completed":
      case "launched":
        return { backgroundColor: '#CB90F1', color: 'white' };
      case "in progress":
      case "development":
        return { backgroundColor: '#F18585', color: 'white' };
      case "planning":
      case "idea":
        return { backgroundColor: 'rgb(59, 130, 246)', color: 'white' };
      default:
        return { backgroundColor: 'rgb(229, 231, 235)', color: 'rgb(75, 85, 99)' };
    }
  };

  if (loading) {
    return (
      <ProtectedRoute requiredRole="founder">
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-300 rounded w-64 mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-96 mb-8"></div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

  if (error || !project) {
    return (
      <ProtectedRoute requiredRole="founder">
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Button
              variant="outline"
              onClick={() => router.back()}
              className="mb-6 flex items-center space-x-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Button>

            <Card className="text-center py-12">
              <CardContent>
                <h2 className="text-2xl font-bold mb-4 text-red-600">
                  {error === 'Project not found' ? 'Project Not Found' : 'Error Loading Project'}
                </h2>
                <p className="text-gray-600 mb-6">
                  {error === 'Project not found'
                    ? 'The project you are looking for does not exist or you do not have access to it.'
                    : 'There was an error loading the project details. Please try again.'}
                </p>
                <div className="space-x-4">
                  <Button onClick={() => router.back()} variant="outline">
                    Go Back
                  </Button>
                  {error !== 'Project not found' && (
                    <Button onClick={fetchProject}>
                      Try Again
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  const kpi = calculateKPI(project);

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
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  onClick={() => router.back()}
                  className="flex items-center space-x-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Dashboard</span>
                </Button>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">
                    {project.name}
                  </h1>
                  {project.is_featured && (
                    <Badge className="mt-2 bg-gradient-to-r from-[#F18585] to-[#CB90F1] text-white">
                      <Star className="h-3 w-3 mr-1" />
                      Featured Project
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Link href={`/public/projects/${projectId}`}>
                  <Button variant="outline" className="flex items-center gap-2">
                    <ExternalLink className="h-4 w-4" />
                    Public View
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {project.project_status && (
                <Badge style={getStatusBadgeStyle(project.project_status)}>
                  {project.project_status}
                </Badge>
              )}
              {project.sector && (
                <Badge variant="outline" className="border-[#CB90F1] text-[#CB90F1]">
                  <Building2 className="mr-1 h-3 w-3" />
                  {project.sector}
                </Badge>
              )}
              {project.maturity && (
                <Badge variant="outline">
                  {project.maturity}
                </Badge>
              )}
            </div>
          </motion.div>

          {/* Metrics Overview */}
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
                    <Eye className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Project Views</p>
                    <p className="text-2xl font-bold text-gray-900">{project.view_count}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#CB90F1]/10 to-[#F18585]/10 border-[#CB90F1]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#CB90F1] to-[#F18585] rounded-lg">
                    <Globe className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Website Clicks</p>
                    <p className="text-2xl font-bold text-gray-900">{project.website_view_count}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#F18585]/10 to-[#CB90F1]/10 border-[#F18585]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-lg">
                    <Share2 className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Social Clicks</p>
                    <p className="text-2xl font-bold text-gray-900">{project.social_view_count}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#CB90F1]/10 to-[#F18585]/10 border-[#CB90F1]/20">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-gradient-to-br from-[#CB90F1] to-[#F18585] rounded-lg">
                    <BarChart3 className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">KPI Score</p>
                    <p className="text-2xl font-bold text-gray-900">{kpi}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Main Content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Project Details */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle>Project Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Description</h4>
                      <p className="text-gray-700">{project.description || "No description provided"}</p>
                    </div>

                    {project.needs && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Current Needs</h4>
                        <p className="text-gray-700">{project.needs}</p>
                      </div>
                    )}

                    <Separator />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-[#CB90F1]" />
                        <span className="text-sm text-gray-600">Created:</span>
                        <span>{formatTime(project.created_at)}</span>
                      </div>

                      {project.address && (
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4 text-[#F18585]" />
                          <span className="text-sm text-gray-600">Location:</span>
                          <span>{project.address}</span>
                        </div>
                      )}

                      {project.legal_status && (
                        <div className="flex items-center space-x-2">
                          <Building2 className="h-4 w-4 text-[#CB90F1]" />
                          <span className="text-sm text-gray-600">Legal Status:</span>
                          <span>{project.legal_status}</span>
                        </div>
                      )}

                      {project.phone && (
                        <div className="flex items-center space-x-2">
                          <Building2 className="h-4 w-4 text-[#F18585]" />
                          <span className="text-sm text-gray-600">Phone:</span>
                          <span>{project.phone}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Team Members */}
              {project.founders && project.founders.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.3 }}
                >
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-[#CB90F1]" />
                        Team Members
                        <Badge variant="outline" className="ml-2 text-xs">
                          {project.founders.length} member{project.founders.length > 1 ? 's' : ''}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {project.founders.map((founder) => (
                          <div key={founder.id} className="group relative">
                            <Button
                              variant="ghost"
                              onClick={() => openFounderModal(founder)}
                              className="w-full h-auto p-0 hover:bg-gradient-to-r hover:from-[#F18585]/5 hover:to-[#CB90F1]/5 transition-all duration-300"
                            >
                              <div className="flex items-center space-x-4 p-4 rounded-xl border border-gray-200/50 bg-white/50 group-hover:border-[#CB90F1]/30 group-hover:shadow-lg transition-all duration-300 w-full">
                                <div className="relative">
                                  <Avatar className="h-14 w-14 ring-2 ring-gray-100 group-hover:ring-[#CB90F1]/20 transition-all">
                                    <AvatarImage src={founder.profile_image} alt={founder.name} />
                                    <AvatarFallback className="bg-gradient-to-br from-[#F18585] to-[#CB90F1] text-white font-semibold text-lg">
                                      {founder.name.substring(0, 2).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <User className="h-3 w-3 text-white" />
                                  </div>
                                </div>
                                <div className="flex-1 text-left min-w-0">
                                  <h4 className="font-semibold text-gray-900 text-base group-hover:text-[#CB90F1] transition-colors truncate">
                                    {founder.name}
                                  </h4>
                                  <p className="text-sm text-gray-600 font-medium mt-1">{founder.role || "Team Member"}</p>
                                  {founder.bio && (
                                    <p className="text-xs text-gray-500 mt-2 line-clamp-2">{founder.bio}</p>
                                  )}
                                  <div className="flex items-center gap-1 mt-3">
                                    {founder.email && (
                                      <div className="w-2 h-2 bg-[#CB90F1] rounded-full" />
                                    )}
                                    {founder.linkedin_url && (
                                      <div className="w-2 h-2 bg-[#F18585] rounded-full" />
                                    )}
                                    <span className="text-xs text-gray-400 ml-2">Click for details</span>
                                  </div>
                                </div>
                              </div>
                            </Button>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </div>

            {/* Right Column */}
            <div className="space-y-6">

              {/* Quick Links */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Links</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Mail className="h-4 w-4 text-[#CB90F1]" />
                      <a
                        href={`mailto:${project.email}`}
                        className="text-sm hover:underline text-[#CB90F1] transition-colors"
                      >
                        {project.email}
                      </a>
                    </div>

                    {project.website_url && (
                      <div className="flex items-center space-x-2">
                        <Globe className="h-4 w-4 text-[#CB90F1]" />
                        <a
                          href={project.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm hover:underline text-[#CB90F1] transition-colors"
                        >
                          Visit Website
                        </a>
                      </div>
                    )}

                    {project.social_media_url && (
                      <div className="flex items-center space-x-2">
                        <Share2 className="h-4 w-4 text-[#F18585]" />
                        <a
                          href={project.social_media_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm hover:underline text-[#F18585] transition-colors"
                        >
                          Social Media
                        </a>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Performance Overview */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-[#F18585]" />
                      Performance
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">KPI Score:</span>
                      <span className="text-sm font-medium">{kpi}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Total Views:</span>
                      <span className="text-sm font-medium">{project.view_count}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Conversion Rate:</span>
                      <span className="text-sm font-medium">
                        {project.view_count > 0
                          ? Math.round(((project.website_view_count + project.social_view_count) / project.view_count) * 100)
                          : 0}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Team Size:</span>
                      <span className="text-sm font-medium">{project.founders?.length || 0} member{(project.founders?.length || 0) !== 1 ? 's' : ''}</span>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>

          {/* Founder Details Modal */}
          <Dialog open={isFounderDialogOpen} onOpenChange={setIsFounderDialogOpen}>
            <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
              <DialogHeader className="relative">
                <Button
                  variant="ghost"
                  size="default"
                  onClick={closeFounderModal}
                  className="absolute -top-2 -right-2 h-8 w-8 rounded-full hover:bg-gray-100"
                >
                  <X className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-4 pr-8">
                  <Avatar className="h-16 w-16 ring-2 ring-[#CB90F1]/20">
                    <AvatarImage src={selectedFounder?.profile_image} alt={selectedFounder?.name} />
                    <AvatarFallback className="bg-gradient-to-br from-[#F18585] to-[#CB90F1] text-white font-semibold text-xl">
                      {selectedFounder?.name.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <DialogTitle className="text-xl font-bold text-gray-900 mb-1">
                      {selectedFounder?.name}
                    </DialogTitle>
                    <Badge
                      variant="outline"
                      className="bg-gradient-to-r from-[#F18585]/10 to-[#CB90F1]/10 border-[#CB90F1]/20 text-[#CB90F1]"
                    >
                      {selectedFounder?.role || "Team Member"}
                    </Badge>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-6 mt-6">
                {/* Bio Section */}
                {selectedFounder?.bio && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                      <User className="h-4 w-4 text-[#CB90F1]" />
                      About
                    </h4>
                    <p className="text-gray-700 text-sm leading-relaxed bg-gray-50 p-3 rounded-lg">
                      {selectedFounder.bio}
                    </p>
                  </div>
                )}

                {/* Contact Information */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                    <Mail className="h-4 w-4 text-[#CB90F1]" />
                    Contact Information
                  </h4>

                  <div className="space-y-3">
                    {selectedFounder?.email && (
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Mail className="h-4 w-4 text-[#CB90F1]" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">Email</p>
                            <p className="text-xs text-gray-600">{selectedFounder.email}</p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="default"
                          onClick={() => window.location.href = `mailto:${selectedFounder.email}`}
                          className="border-[#CB90F1]/20 text-[#CB90F1] hover:bg-[#CB90F1] hover:text-white transition-all"
                        >
                          <Mail className="h-3 w-3 mr-1" />
                          Send Email
                        </Button>
                      </div>
                    )}

                    {selectedFounder?.linkedin_url && (
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <Building2 className="h-4 w-4 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">LinkedIn</p>
                            <p className="text-xs text-gray-600">Professional profile</p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="default"
                          onClick={() => window.open(selectedFounder.linkedin_url, '_blank')}
                          className="border-blue-600/20 text-blue-600 hover:bg-blue-600 hover:text-white transition-all"
                        >
                          <ExternalLink className="h-3 w-3 mr-1" />
                          View Profile
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex gap-2">
                    {selectedFounder?.email && (
                      <Button
                        onClick={() => window.location.href = `mailto:${selectedFounder.email}`}
                        className="flex-1 bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white transition-all"
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        Contact {selectedFounder.name.split(' ')[0]}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={closeFounderModal}
                      className="border-gray-200 hover:border-gray-300"
                    >
                      Close
                    </Button>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </ProtectedRoute>
  );
}
