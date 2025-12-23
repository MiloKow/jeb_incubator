"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building, 
  MapPin, 
  Calendar, 
  Globe, 
  ExternalLink, 
  TrendingUp, 
  Users, 
  User as UserIcon
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { formatUrl } from "@/lib/utils";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  profile_image?: string;
  created_at: string;
  last_login?: string;
  founder_details?: {
    id: number;
    bio?: string;
    linkedin_url?: string;
    role_in_startup?: string;
    startup?: {
      id: number;
      name: string;
      description?: string;
      sector?: string;
      address?: string;
      website_url?: string;
      maturity?: string;
      project_status?: string;
      logo?: string;
      email?: string;
      phone?: string;
      social_media_url?: string;
      needs?: string;
      created_at: string;
    };
  };
  investor_details?: {
    id: number;
    investor_type?: string;
    investment_focus?: string;
    description?: string;
    legal_status?: string;
    address?: string;
    phone?: string;
    total_investments: number;
    invested_startups: Array<{
      id: number;
      name: string;
      description?: string;
      sector?: string;
      address?: string;
      maturity?: string;
      project_status?: string;
      logo?: string;
      website_url?: string;
      investment_date: string;
    }>;
  };
}

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: number | null;
}

import { API_BASE_URL } from '@/lib/config';

export function UserProfileModal({ isOpen, onClose, userId }: UserProfileModalProps) {
  const { token } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUserProfile = useCallback(async () => {
    if (!userId || !token) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/users/${userId}/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user profile');
      }

      const data = await response.json();
      setProfile(data);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setError('Failed to load user profile');
    } finally {
      setLoading(false);
    }
  }, [userId, token]);

  useEffect(() => {
    if (isOpen && userId && token) {
      fetchUserProfile();
    }
  }, [isOpen, userId, token, fetchUserProfile]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getRoleColor = (role: string) => {
    switch (role.toLowerCase()) {
      case 'founder':
        return 'bg-blue-100 text-blue-800';
      case 'investor':
        return 'bg-green-100 text-green-800';
      case 'admin':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (status?.toLowerCase()) {
      case "ideation":
        return { backgroundColor: 'rgb(107, 114, 128)', color: 'white' };
      case "development":
        return { backgroundColor: 'rgb(59, 130, 246)', color: 'white' };
      case "beta":
        return { backgroundColor: 'rgb(251, 191, 36)', color: 'white' };
      case "launch":
        return { backgroundColor: 'rgb(34, 197, 94)', color: 'white' };
      case "scaling":
        return { backgroundColor: 'rgb(168, 85, 247)', color: 'white' };
      default:
        return { backgroundColor: 'rgb(229, 231, 235)', color: 'rgb(75, 85, 99)' };
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>User Profile</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="space-y-6">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
            <Skeleton className="h-32 w-full" />
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={fetchUserProfile} variant="outline">
              Try Again
            </Button>
          </div>
        ) : profile ? (
          <div className="space-y-6">
            {/* Basic Profile Info */}
            <div className="flex items-start space-x-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={profile.profile_image} />
                <AvatarFallback>
                  {profile.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="text-xl font-semibold">{profile.name}</h3>
                  <Badge className={getRoleColor(profile.role)}>
                    {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
                  </Badge>
                </div>
                <p className="text-gray-600 mb-2">{profile.email}</p>
                <div className="flex items-center text-sm text-gray-500">
                  <Calendar className="h-4 w-4 mr-1" />
                  Joined {formatDate(profile.created_at)}
                </div>
              </div>
            </div>

            {/* Founder Details */}
            {profile.founder_details && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Building className="h-5 w-5 mr-2" />
                    Founder Profile
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {profile.founder_details.bio && (
                    <div>
                      <h4 className="font-medium mb-2">Bio</h4>
                      <p className="text-gray-600">{profile.founder_details.bio}</p>
                    </div>
                  )}

                  {profile.founder_details.linkedin_url && (
                    <div>
                      <a
                        href={formatUrl(profile.founder_details.linkedin_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-blue-600 hover:text-blue-800"
                      >
                        <ExternalLink className="h-4 w-4 mr-1" />
                        LinkedIn Profile
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </a>
                    </div>
                  )}

                  {profile.founder_details.startup && (
                    <div>
                      <h4 className="font-medium mb-3">Founded Startup</h4>
                      <Card className="border-l-4 border-l-blue-500">
                        <CardContent className="p-4">
                          <div className="flex items-start space-x-3">
                            {profile.founder_details.startup.logo && (
                              <Image
                                src={profile.founder_details.startup.logo}
                                alt={profile.founder_details.startup.name}
                                width={48}
                                height={48}
                                className="rounded object-cover"
                              />
                            )}
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <h5 className="font-semibold">{profile.founder_details.startup.name}</h5>
                                {profile.founder_details.startup.project_status && (
                                  <Badge style={getStatusBadgeStyle(profile.founder_details.startup.project_status)}>
                                    {profile.founder_details.startup.project_status}
                                  </Badge>
                                )}
                              </div>
                              
                              {profile.founder_details.startup.description && (
                                <p className="text-gray-600 mb-2">{profile.founder_details.startup.description}</p>
                              )}
                              
                              <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                {profile.founder_details.startup.sector && (
                                  <span className="flex items-center">
                                    <Building className="h-3 w-3 mr-1" />
                                    {profile.founder_details.startup.sector}
                                  </span>
                                )}
                                {profile.founder_details.startup.address && (
                                  <span className="flex items-center">
                                    <MapPin className="h-3 w-3 mr-1" />
                                    {profile.founder_details.startup.address}
                                  </span>
                                )}
                                {profile.founder_details.startup.maturity && (
                                  <span className="flex items-center">
                                    <TrendingUp className="h-3 w-3 mr-1" />
                                    {profile.founder_details.startup.maturity}
                                  </span>
                                )}
                              </div>

                              {profile.founder_details.startup.website_url && (
                                <div className="mt-2">
                                  <a
                                    href={formatUrl(profile.founder_details.startup.website_url)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center text-blue-600 hover:text-blue-800 text-sm"
                                  >
                                    <Globe className="h-3 w-3 mr-1" />
                                    Visit Website
                                    <ExternalLink className="h-3 w-3 ml-1" />
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {profile.founder_details.role_in_startup && (
                    <div>
                      <h4 className="font-medium mb-1">Role</h4>
                      <p className="text-gray-600">{profile.founder_details.role_in_startup}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Investor Details */}
            {profile.investor_details && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <TrendingUp className="h-5 w-5 mr-2" />
                    Investor Profile
                  </CardTitle>
                  <CardDescription>
                    {profile.investor_details.total_investments} active investments
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {profile.investor_details.investor_type && (
                      <div>
                        <h4 className="font-medium mb-1">Investor Type</h4>
                        <p className="text-gray-600">{profile.investor_details.investor_type}</p>
                      </div>
                    )}

                    {profile.investor_details.investment_focus && (
                      <div>
                        <h4 className="font-medium mb-1">Investment Focus</h4>
                        <p className="text-gray-600">{profile.investor_details.investment_focus}</p>
                      </div>
                    )}
                  </div>

                  {profile.investor_details.description && (
                    <div>
                      <h4 className="font-medium mb-2">Description</h4>
                      <p className="text-gray-600">{profile.investor_details.description}</p>
                    </div>
                  )}

                  {profile.investor_details.legal_status && (
                    <div>
                      <h4 className="font-medium mb-1">Legal Status</h4>
                      <p className="text-gray-600">{profile.investor_details.legal_status}</p>
                    </div>
                  )}

                  {profile.investor_details.address && (
                    <div>
                      <h4 className="font-medium mb-1">Address</h4>
                      <p className="text-gray-600">{profile.investor_details.address}</p>
                    </div>
                  )}

                  {profile.investor_details.phone && (
                    <div>
                      <h4 className="font-medium mb-1">Phone</h4>
                      <p className="text-gray-600">{profile.investor_details.phone}</p>
                    </div>
                  )}

                  {profile.investor_details.invested_startups.length > 0 && (
                    <div>
                      <h4 className="font-medium mb-3 flex items-center">
                        <Users className="h-4 w-4 mr-1" />
                        Portfolio ({profile.investor_details.invested_startups.length} companies)
                      </h4>
                      <div className="grid gap-3">
                        {profile.investor_details.invested_startups.map((startup) => (
                          <Card key={startup.id} className="border-l-4 border-l-green-500">
                            <CardContent className="p-3">
                              <div className="flex items-start space-x-3">
                                {startup.logo && (
                                  <Image
                                    src={startup.logo}
                                    alt={startup.name}
                                    width={32}
                                    height={32}
                                    className="rounded object-cover"
                                  />
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center space-x-2 mb-1">
                                    <h6 className="font-medium truncate">{startup.name}</h6>
                                    {startup.project_status && (
                                      <Badge 
                                        style={getStatusBadgeStyle(startup.project_status)}
                                        className="text-xs"
                                      >
                                        {startup.project_status}
                                      </Badge>
                                    )}
                                  </div>
                                  
                                  {startup.description && (
                                    <p className="text-sm text-gray-600 mb-1 line-clamp-2">{startup.description}</p>
                                  )}
                                  
                                  <div className="flex items-center space-x-3 text-xs text-gray-500">
                                    {startup.sector && (
                                      <span className="flex items-center">
                                        <Building className="h-3 w-3 mr-1" />
                                        {startup.sector}
                                      </span>
                                    )}
                                    {startup.address && (
                                      <span className="flex items-center">
                                        <MapPin className="h-3 w-3 mr-1" />
                                        {startup.address}
                                      </span>
                                    )}
                                    <span className="flex items-center">
                                      <Calendar className="h-3 w-3 mr-1" />
                                      Invested {formatDate(startup.investment_date)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Regular User (no special role details) */}
            {!profile.founder_details && !profile.investor_details && (
              <Card>
                <CardContent className="p-6 text-center">
                  <UserIcon className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600">
                    This user hasn&apos;t set up their founder or investor profile yet.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
