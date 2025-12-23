"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/contexts/AuthContext";
import { formatUrl } from "@/lib/utils";
import {
  Plus,
  Edit3,
  Trash2,
  Building2,
  Mail,
  Globe,
  Calendar,
  Save,
  X,
  Briefcase,
  TrendingUp,
  Users,
  UserPlus,
  Search,
  Phone,
  Edit,
  AlertTriangle,
  Settings
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { API_BASE_URL } from '@/lib/config';

interface Startup {
  id: number;
  name: string;
  legal_status?: string;
  address?: string;
  email: string;
  phone?: string;
  description?: string;
  website_url?: string;
  social_media_url?: string;
  project_status?: string;
  needs?: string;
  sector?: string;
  maturity?: string;
  is_featured: boolean;
  logo?: string;
  created_at: string;
  updated_at: string;
  founders?: Array<{
    id: number;
    name: string;
    email?: string;
    role?: string;
  }>;
}

interface Founder {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  bio?: string;
  linkedin_url?: string;
  profile_image?: string;
}

interface User {
  id: number;
  name: string;
  email: string;
}

const SECTORS = [
  "Technology", "HealthTech", "FinTech", "EdTech", "GreenTech",
  "AgriTech", "SpaceTech", "IoT", "AI/ML", "Blockchain", "Other"
];

const MATURITY_STAGES = [
  "Idea", "Early Stage", "MVP", "Growth", "Scale-up", "Established"
];

const PROJECT_STATUS = [
  "Active", "Seeking Investment", "Development", "Launch Ready", "Pivoting", "On Hold"
];

export default function StartupProfilePage() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [startups, setStartups] = useState<Startup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingStartup, setEditingStartup] = useState<Startup | null>(null);
  const [selectedStartupForFounders, setSelectedStartupForFounders] = useState<Startup | null>(null);
  const [founders, setFounders] = useState<Founder[]>([]);
  const [searchEmail, setSearchEmail] = useState("");
  const [searchingUser, setSearchingUser] = useState(false);
  const [foundUser, setFoundUser] = useState<User | null>(null);

  const [founderProfile, setFounderProfile] = useState<Founder | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [editingFounder, setEditingFounder] = useState<Founder | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const fetchFounderProfile = useCallback(async () => {
    if (!user?.founder_id || !token) return;

    try {
      setProfileLoading(true);
      const response = await fetch(`${API_BASE_URL}/founders/${user.founder_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch founder profile: ${response.status}`);
      }

      const data = await response.json();
      setFounderProfile(data);
    } catch (err) {
      console.error("Error fetching founder profile:", err);
      // Don't set error for profile, just log it
    } finally {
      setProfileLoading(false);
    }
  }, [user?.founder_id, token]);

  // Update founder profile
  const handleUpdateFounder = async (founder: Founder) => {
    try {
      const response = await fetch(`${API_BASE_URL}/founders/${founder.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: founder.name,
          email: founder.email,
          phone: founder.phone,
          role: founder.role,
          bio: founder.bio,
          linkedin_url: founder.linkedin_url,
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to update founder profile: ${response.status}`);
      }

      const updatedFounder = await response.json();
      setFounderProfile(updatedFounder);
      setEditingFounder(null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update founder profile");
    }
  };

  const handleDeleteFounder = async () => {
    if (!founderProfile || !user) return;

    try {
      const founderResponse = await fetch(`${API_BASE_URL}/founders/${founderProfile.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });

      if (!founderResponse.ok) {
        throw new Error(`Failed to delete founder profile: ${founderResponse.status}`);
      }

      // Update user to remove founder_id reference
      const userResponse = await fetch(`${API_BASE_URL}/users/${user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          founder_id: null
        })
      });

      if (!userResponse.ok) {
        console.warn('Failed to update user founder_id reference');
      }

      setFounderProfile(null);
      setShowDeleteConfirm(false);
      setError(null);
      router.push('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete founder profile");
      setShowDeleteConfirm(false);
    }
  };

  // Fetch user's startups
  const fetchStartups = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // For now, fetch all startups - in production you'd filter by user
      const response = await fetch(`${API_BASE_URL}/startups`);
      if (!response.ok) {
        throw new Error(`Failed to fetch startups: ${response.status}`);
      }

      const data = await response.json();
      // Filter by current user's email for demo purposes
      const userStartups = data.filter((startup: Startup) =>
        startup.email === user?.email || startup.founders?.some(f => f.email === user?.email)
      );

      setStartups(userStartups);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch startups");
      console.error("Error fetching startups:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchStartups();
      fetchFounderProfile();
    }
  }, [user, fetchStartups, fetchFounderProfile]);

  // Function to normalize URL
  const normalizeUrl = (url: string): string => {
    if (!url || !url.trim()) return '';

    const trimmed = url.trim();

    // If URL already has protocol, return as is
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }

    // Add https:// by default
    return `https://${trimmed}`;
  };


  const handleUpdateStartup = async (startup: Startup) => {
    try {
      const updateData = {
        name: startup.name,
        email: startup.email,
        description: startup.description,
        website_url: normalizeUrl(startup.website_url || ''),
        social_media_url: startup.social_media_url,
        project_status: startup.project_status,
        needs: startup.needs,
        sector: startup.sector,
        maturity: startup.maturity,
        legal_status: startup.legal_status,
        address: startup.address,
        phone: startup.phone,
        is_featured: startup.is_featured
      };

      console.log("=== DEBUG UPDATE STARTUP ===");
      console.log("Original website URL:", startup.website_url);
      console.log("Normalized website URL:", updateData.website_url);

      const response = await fetch(`${API_BASE_URL}/startups/${startup.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData)
      });

      if (!response.ok) {
        if (response.status === 400 || response.status === 422 || response.status === 500) {
          const errorData = await response.json();
          throw new Error(errorData.detail || "Validation error");
        }
        throw new Error(`Failed to update startup: ${response.status}`);
      }

      setEditingStartup(null);
      fetchStartups();
      setError(null); // Clear any previous errors on success
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update startup");
    }
  };

  const handleDeleteStartup = async (startupId: number) => {
    if (!confirm("Are you sure you want to delete this project?")) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/startups/${startupId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to delete startup: ${response.status}`);
      }

      fetchStartups();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete startup");
    }
  };

  // Fetch founders for a specific startup
  const fetchFounders = async (startupId: number) => {
    try {
      console.log(`Fetching founders for startup ${startupId}`);
      const response = await fetch(`${API_BASE_URL}/startups/${startupId}/founders`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch founders: ${response.status}`);
      }
      const data = await response.json();
      console.log(`Fetched ${data.length} founders for startup ${startupId}:`, data);
      setFounders(data);
    } catch (err) {
      console.error("Error fetching founders:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch founders");
    }
  };

  // Search user by email
  const searchUserByEmail = async () => {
    if (!searchEmail.trim()) return;

    try {
      setSearchingUser(true);
      setFoundUser(null);

      const response = await fetch(`${API_BASE_URL}/users/search?email=${encodeURIComponent(searchEmail.trim())}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("No user found with this email address");
        } else if (response.status === 422) {
          const errorData = await response.json();
          throw new Error(errorData.detail || "Invalid request parameters");
        }
        throw new Error(`Search failed: ${response.status}`);
      }

      const userData = await response.json();
      setFoundUser(userData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to search user");
      setFoundUser(null);
    } finally {
      setSearchingUser(false);
    }
  };

  // Add founder to startup
  const addFounder = async (startupId: number, userData: User) => {
    try {
      // Check if user is already a founder (case-insensitive email comparison)
      const existing = founders.find(f => f.email?.toLowerCase() === userData.email?.toLowerCase());
      if (existing) {
        throw new Error("This user is already a founder of this project");
      }

      const founderData = {
        startup_id: startupId,
        name: userData.name,
        email: userData.email,
        role: "Co-Founder"
      };

      console.log("Sending founder data:", founderData);
      console.log("API URL:", `${API_BASE_URL}/founders`);
      console.log("Headers:", {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token ? 'TOKEN_EXISTS' : 'NO_TOKEN'}`,
      });

      const response = await fetch(`${API_BASE_URL}/founders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(founderData)
      });

      console.log("Response status:", response.status);
      console.log("Response headers:", Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const responseText = await response.text();
        console.error("Error response text:", responseText);

        let errorData;
        try {
          errorData = JSON.parse(responseText);
        } catch {
          errorData = { detail: responseText };
        }

        console.error("Failed to add founder:", errorData);
        throw new Error(errorData.detail || errorData.message || `HTTP ${response.status}: ${responseText}`);
      }

      const newFounder = await response.json();
      console.log("Successfully added founder:", newFounder);

      // Refresh founders list
      await fetchFounders(startupId);
      setSearchEmail("");
      setFoundUser(null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add founder");
    }
  };

  // Remove founder from startup
  const removeFounder = async (founderId: number, startupId: number) => {
    // Find the founder to be removed
    const founderToRemove = founders.find(f => f.id === founderId);

    // Check if user is trying to remove themselves
    if (founderToRemove && founderToRemove.email === user?.email) {
      setError("You cannot remove yourself from the project team.");
      return;
    }

    if (!confirm("Are you sure you want to remove this founder?")) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/founders/${founderId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to remove founder: ${response.status}`);
      }

      // Refresh founders list
      fetchFounders(startupId);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove founder");
    }
  };

  // Open founders management modal
  const openFoundersModal = (startup: Startup) => {
    setSelectedStartupForFounders(startup);
    fetchFounders(startup.id);
    setSearchEmail("");
    setFoundUser(null);
    setError(null);
  };

  return (
    <ProtectedRoute requiredRole="founder">
      <div className="p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            My Profile
          </h1>
          <p className="text-gray-600 mt-2">
            Manage your founder profile and startup projects
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Founder Profile Section */}
        {profileLoading ? (
          <div className="mb-8">
            <Card className="border-gray-200">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gray-200 rounded-full animate-pulse"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-6 bg-gray-200 rounded animate-pulse w-48"></div>
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-32"></div>
                  </div>
                </div>
              </CardHeader>
            </Card>
          </div>
        ) : founderProfile && (
          <div className="mb-8">
            <Card className="border-gray-200 shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-start gap-4">
                  {founderProfile.profile_image ? (
                    <div className="w-16 h-16 rounded-full overflow-hidden flex-shrink-0 ring-2 ring-[#F18585]/20">
                      <Image
                        src={founderProfile.profile_image}
                        alt={founderProfile.name || 'Founder Profile'}
                        width={64}
                        height={64}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // Fallback to initials if image fails to load
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          const parent = target.parentElement;
                          if (parent) {
                            parent.innerHTML = `<div class="w-16 h-16 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full flex items-center justify-center text-white text-xl font-bold">${founderProfile.name?.charAt(0)?.toUpperCase() || user?.name?.charAt(0)?.toUpperCase() || 'F'}</div>`;
                          }
                        }}
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
                      {founderProfile.name?.charAt(0)?.toUpperCase() || user?.name?.charAt(0)?.toUpperCase() || 'F'}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl font-semibold text-gray-900">
                          {founderProfile.name || user?.name || 'Founder Profile'}
                        </h2>
                        {founderProfile.role && (
                          <Badge variant="secondary" className="bg-gradient-to-r from-[#F18585]/10 to-[#CB90F1]/10 text-[#F18585] border-[#F18585]/20">
                            {founderProfile.role}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="default"
                          onClick={() => setEditingFounder(founderProfile)}
                          className="border-gray-200 hover:border-[#CB90F1] hover:text-[#CB90F1] text-xs px-2 py-1"
                        >
                          <Edit className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                        <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="default"
                              className="border-red-200 hover:border-red-500 hover:text-red-500 text-red-600 text-xs px-2 py-1"
                            >
                              <Trash2 className="h-3 w-3 mr-1" />
                              Delete
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle className="flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5 text-red-500" />
                                Delete Founder Profile
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete your founder profile
                                and remove all associated data. Your user account will remain active but the
                                founder reference will be removed.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={handleDeleteFounder}
                                className="bg-red-600 hover:bg-red-700"
                              >
                                Delete Profile
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm text-gray-600">
                      {founderProfile.email && (
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-[#F18585] flex-shrink-0" />
                          <span>{founderProfile.email}</span>
                        </div>
                      )}

                      {founderProfile.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-[#CB90F1] flex-shrink-0" />
                          <span>{founderProfile.phone}</span>
                        </div>
                      )}

                      {founderProfile.linkedin_url && (
                        <div className="flex items-center gap-2">
                          <span className="w-4 h-4 flex items-center justify-center text-[#CB90F1] flex-shrink-0">💼</span>
                          <a
                            href={formatUrl(founderProfile.linkedin_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#CB90F1] hover:underline truncate"
                          >
                            LinkedIn Profile
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {founderProfile.bio && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <h3 className="text-sm font-semibold text-gray-900 mb-2">About</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {founderProfile.bio}
                    </p>
                  </div>
                )}
              </CardHeader>
            </Card>
          </div>
        )}

        {/* Action Bar */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Projects ({startups.length})
            </h2>
          </div>
        </div>

        {/* Projects Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full animate-pulse"></div>
              <p className="text-gray-600">Loading your projects...</p>
            </div>
          </div>
        ) : startups.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-[#F18585]/20 to-[#CB90F1]/20 rounded-full flex items-center justify-center">
              <Building2 className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No projects yet</h3>
            <p className="text-gray-600 mb-4">
              Create your first startup project to get started.
            </p>
            <Button
              onClick={() => router.push('/startup/create')}
              className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Project
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {startups.map((startup) => (
              <Card key={startup.id} className="hover:shadow-lg transition-shadow border-gray-200 flex flex-col min-h-[280px] overflow-hidden">
                <CardHeader className="pb-3 flex-shrink-0">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base md:text-lg text-gray-900 mb-2 truncate">
                        {startup.name}
                      </CardTitle>
                      <div className="flex flex-wrap gap-1 md:gap-2">
                        {startup.sector && (
                          <Badge variant="secondary" className="bg-gradient-to-r from-[#F18585]/10 to-[#CB90F1]/10 text-[#F18585] border-[#F18585]/20 text-xs shrink-0">
                            <Briefcase className="h-3 w-3 mr-1 flex-shrink-0" />
                            <span className="truncate">{startup.sector}</span>
                          </Badge>
                        )}
                        {startup.maturity && (
                          <Badge variant="secondary" className="bg-gradient-to-r from-[#CB90F1]/10 to-[#F18585]/10 text-[#CB90F1] border-[#CB90F1]/20 text-xs shrink-0">
                            <TrendingUp className="h-3 w-3 mr-1 flex-shrink-0" />
                            <span className="truncate">{startup.maturity}</span>
                          </Badge>
                        )}
                        {startup.is_featured && (
                          <Badge className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] text-white text-xs shrink-0">
                            Featured
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pb-3 flex-1 flex flex-col">
                  <CardDescription className="text-gray-600 mb-4 line-clamp-3 text-sm md:text-base flex-1 break-words">
                    {startup.description || "No description provided"}
                  </CardDescription>

                  <div className="space-y-2 text-xs md:text-sm text-gray-500">
                    {startup.email && (
                      <div className="flex items-center gap-2 min-w-0">
                        <Mail className="h-3 w-3 md:h-4 md:w-4 text-[#F18585] flex-shrink-0" />
                        <span className="truncate text-xs">{startup.email}</span>
                      </div>
                    )}
                    {startup.website_url && (
                      <div className="flex items-center gap-2 min-w-0">
                        <Globe className="h-3 w-3 md:h-4 md:w-4 text-[#CB90F1] flex-shrink-0" />
                        <a
                          href={formatUrl(startup.website_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#CB90F1] hover:underline truncate text-xs"
                          title={startup.website_url}
                        >
                          {startup.website_url.replace(/^https?:\/\//, '')}
                        </a>
                      </div>
                    )}
                    {startup.legal_status && (
                      <div className="flex items-center gap-2 min-w-0">
                        <Building2 className="h-3 w-3 md:h-4 md:w-4 text-[#F18585] flex-shrink-0" />
                        <span className="truncate text-xs">{startup.legal_status}</span>
                      </div>
                    )}
                    {startup.needs && (
                      <div className="flex items-center gap-2 min-w-0">
                        <TrendingUp className="h-3 w-3 md:h-4 md:w-4 text-[#CB90F1] flex-shrink-0" />
                        <span className="truncate text-xs">{startup.needs}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="h-3 w-3 md:h-4 md:w-4 text-gray-400 flex-shrink-0" />
                      <span className="text-xs">Created {new Date(startup.created_at).toLocaleDateString()}</span>
                    </div>
                    {startup.founders && startup.founders.length > 0 && (
                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="h-3 w-3 md:h-4 md:w-4 text-[#CB90F1] flex-shrink-0" />
                        <span className="text-[#CB90F1] text-xs">
                          {startup.founders.length} founder{startup.founders.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="pt-3 border-t border-gray-100 flex-shrink-0">
                  <div className="flex w-full gap-1 md:gap-2">
                    <Button
                      variant="outline"
                      size="default"
                      onClick={() => router.push(`/startup/projects/${startup.id}`)}
                      className="flex-1 bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white border-0 text-xs px-2 py-1"
                    >
                      <Settings className="h-3 w-3 sm:mr-1" />
                      <span className="hidden sm:inline">Manage</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="default"
                      onClick={() => setEditingStartup(startup)}
                      className="flex-1 border-gray-200 hover:border-[#CB90F1] hover:text-[#CB90F1] text-xs px-2 py-1"
                    >
                      <Edit3 className="h-3 w-3 sm:mr-1" />
                      <span className="hidden sm:inline">Edit</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="default"
                      onClick={() => openFoundersModal(startup)}
                      className="flex-1 border-gray-200 hover:border-[#CB90F1] hover:text-[#CB90F1] text-xs px-2 py-1"
                    >
                      <Users className="h-3 w-3 sm:mr-1" />
                      <span className="hidden sm:inline">Team</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="default"
                      onClick={() => handleDeleteStartup(startup.id)}
                      className="border-red-200 hover:border-red-500 hover:text-red-500 text-red-600 px-2 py-1"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        {/* Edit Modal */}
        {editingStartup && (
          <Dialog open={!!editingStartup} onOpenChange={(open) => {
            if (!open) {
              setEditingStartup(null);
              setError(null); // Clear error when closing modal
            }
          }}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Project</DialogTitle>
                <DialogDescription>
                  Update your project information.
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-6 py-4">
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <label className="font-semibold text-gray-900">Project Name *</label>
                    <Input
                      value={editingStartup.name}
                      onChange={(e) => setEditingStartup({...editingStartup, name: e.target.value})}
                      placeholder="Enter project name"
                    />
                  </div>

                  <div className="grid gap-2">
                    <label className="font-semibold text-gray-900">Email *</label>
                    <Input
                      type="email"
                      value={editingStartup.email}
                      onChange={(e) => setEditingStartup({...editingStartup, email: e.target.value})}
                      placeholder="project@company.com"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <label className="font-semibold text-gray-900">Sector</label>
                      <Select
                        value={editingStartup.sector || "Technology"}
                        onValueChange={(value) => setEditingStartup({...editingStartup, sector: value})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {SECTORS.map(sector => (
                            <SelectItem key={sector} value={sector}>{sector}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid gap-2">
                      <label className="font-semibold text-gray-900">Maturity</label>
                      <Select
                        value={editingStartup.maturity || "Idea"}
                        onValueChange={(value) => setEditingStartup({...editingStartup, maturity: value})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {MATURITY_STAGES.map(stage => (
                            <SelectItem key={stage} value={stage}>{stage}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <label className="font-semibold text-gray-900">Description</label>
                    <Textarea
                      value={editingStartup.description || ""}
                      onChange={(e) => setEditingStartup({...editingStartup, description: e.target.value})}
                      placeholder="Describe your project..."
                      rows={4}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <label className="font-semibold text-gray-900">Legal Status</label>
                      <Input
                        value={editingStartup.legal_status || ""}
                        onChange={(e) => setEditingStartup({...editingStartup, legal_status: e.target.value})}
                        placeholder="SAS, SARL, Auto-entrepreneur, etc."
                      />
                    </div>

                    <div className="grid gap-2">
                      <label className="font-semibold text-gray-900">Needs</label>
                      <Input
                        value={editingStartup.needs || ""}
                        onChange={(e) => setEditingStartup({...editingStartup, needs: e.target.value})}
                        placeholder="Funding, Technical expertise, etc."
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <label className="font-semibold text-gray-900">Website</label>
                      <Input
                        value={editingStartup.website_url || ""}
                        onChange={(e) => setEditingStartup({...editingStartup, website_url: e.target.value})}
                        placeholder="yoursite.com or https://yoursite.com"
                      />
                      <p className="text-xs text-gray-500">
                        URL will be automatically prefixed with https:// if needed
                      </p>
                    </div>

                    <div className="grid gap-2">
                      <label className="font-semibold text-gray-900">Status</label>
                      <Select
                        value={editingStartup.project_status || "Active"}
                        onValueChange={(value) => setEditingStartup({...editingStartup, project_status: value})}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PROJECT_STATUS.map(status => (
                            <SelectItem key={status} value={status}>{status}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setEditingStartup(null)}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  onClick={() => handleUpdateStartup(editingStartup)}
                  className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white"
                  disabled={!editingStartup.name || !editingStartup.email}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* Edit Founder Profile Modal */}
        {editingFounder && (
          <Dialog open={!!editingFounder} onOpenChange={(open) => {
            if (!open) {
              setEditingFounder(null);
              setError(null);
            }
          }}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Founder Profile</DialogTitle>
                <DialogDescription>
                  Update your founder profile information.
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-6 py-4">
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <label className="font-semibold text-gray-900">Name *</label>
                    <Input
                      value={editingFounder.name}
                      onChange={(e) => setEditingFounder({...editingFounder, name: e.target.value})}
                      placeholder="Enter your full name"
                    />
                  </div>

                  <div className="grid gap-2">
                    <label className="font-semibold text-gray-900">Email *</label>
                    <Input
                      type="email"
                      value={editingFounder.email}
                      onChange={(e) => setEditingFounder({...editingFounder, email: e.target.value})}
                      placeholder="your.email@example.com"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <label className="font-semibold text-gray-900">Phone</label>
                      <Input
                        type="tel"
                        value={editingFounder.phone || ""}
                        onChange={(e) => setEditingFounder({...editingFounder, phone: e.target.value})}
                        placeholder="+33 1 23 45 67 89"
                      />
                    </div>

                    <div className="grid gap-2">
                      <label className="font-semibold text-gray-900">Role</label>
                      <Input
                        value={editingFounder.role || ""}
                        onChange={(e) => setEditingFounder({...editingFounder, role: e.target.value})}
                        placeholder="CEO, CTO, Founder, etc."
                      />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <label className="font-semibold text-gray-900">LinkedIn URL</label>
                    <Input
                      value={editingFounder.linkedin_url || ""}
                      onChange={(e) => setEditingFounder({...editingFounder, linkedin_url: e.target.value})}
                      placeholder="https://linkedin.com/in/yourprofile"
                    />
                  </div>

                  <div className="grid gap-2">
                    <label className="font-semibold text-gray-900">Bio</label>
                    <Textarea
                      value={editingFounder.bio || ""}
                      onChange={(e) => setEditingFounder({...editingFounder, bio: e.target.value})}
                      placeholder="Tell us about yourself, your experience, and your vision..."
                      rows={4}
                    />
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setEditingFounder(null)}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  onClick={() => handleUpdateFounder(editingFounder)}
                  className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white"
                  disabled={!editingFounder.name || !editingFounder.email}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* Founders Management Modal */}
        {selectedStartupForFounders && (
          <Dialog
            open={!!selectedStartupForFounders}
            onOpenChange={(open) => {
              if (!open) {
                setSelectedStartupForFounders(null);
                setFounders([]);
                setSearchEmail("");
                setFoundUser(null);
                setError(null);
              }
            }}
          >
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-[#CB90F1]" />
                  Manage Team - {selectedStartupForFounders.name}
                </DialogTitle>
                <DialogDescription>
                  Add or remove founders for this project. Search by exact email address.
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-6 py-4">
                {/* Current Founders */}
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">Current Team Members</h3>
                  {founders.length === 0 ? (
                    <p className="text-gray-500 text-sm">No team members yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {founders.map((founder) => (
                        <div
                          key={founder.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full flex items-center justify-center text-white text-sm font-semibold">
                              {founder.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{founder.name}</p>
                              <p className="text-sm text-gray-600">{founder.email}</p>
                              {founder.role && (
                                <Badge variant="secondary" className="text-xs mt-1">
                                  {founder.role}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="default"
                            onClick={() => removeFounder(founder.id, selectedStartupForFounders.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add New Founder */}
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Add New Team Member</h3>
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter exact email address..."
                        value={searchEmail}
                        onChange={(e) => setSearchEmail(e.target.value)}
                        className="flex-1"
                        onKeyPress={(e) => e.key === 'Enter' && searchUserByEmail()}
                      />
                      <Button
                        onClick={searchUserByEmail}
                        disabled={!searchEmail.trim() || searchingUser}
                        className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white"
                      >
                        {searchingUser ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        ) : (
                          <Search className="h-4 w-4" />
                        )}
                      </Button>
                    </div>

                    {foundUser && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                              {foundUser.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{foundUser.name}</p>
                              <p className="text-sm text-gray-600">{foundUser.email}</p>
                            </div>
                          </div>
                          <Button
                            onClick={() => addFounder(selectedStartupForFounders.id, foundUser)}
                            size="default"
                            className="bg-green-600 hover:bg-green-700 text-white"
                          >
                            <UserPlus className="h-4 w-4 mr-1" />
                            Add
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setSelectedStartupForFounders(null)}
                >
                  <X className="h-4 w-4 mr-2" />
                  Close
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </ProtectedRoute>
  );
}
