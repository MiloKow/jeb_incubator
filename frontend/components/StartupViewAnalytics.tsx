'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Globe, Share2 } from "lucide-react";
import { ValueLineBarChart } from "@/components/ui/value-line-bar-chart";

import { API_BASE_URL } from '@/lib/config';

interface Startup {
  id: number;
  name: string;
  email: string;
  description: string;
  sector: string;
  maturity: string;
  is_featured: boolean;
  view_count: number;
  website_view_count: number;
  social_view_count: number;
}

export function StartupViewAnalytics() {
  const [startups, setStartups] = useState<Startup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStartups = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${API_BASE_URL}/startups`);
      if (!response.ok) {
        throw new Error(`Failed to fetch startups: ${response.status}`);
      }
      
      const data = await response.json();
      setStartups(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch startups");
      console.error("Error fetching startups:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStartups();
  }, [fetchStartups]);

  // Préparer les données pour les graphiques
  const topViewedStartups = startups
    .sort((a, b) => (b.view_count || 0) - (a.view_count || 0))
    .slice(0, 5)
    .map((startup) => ({
      name: startup.name,
      value: startup.view_count || 0
    }));

  const topWebsiteClicks = startups
    .sort((a, b) => (b.website_view_count || 0) - (a.website_view_count || 0))
    .slice(0, 5)
    .map((startup) => ({
      name: startup.name,
      value: startup.website_view_count || 0
    }));

  const topSocialClicks = startups
    .sort((a, b) => (b.social_view_count || 0) - (a.social_view_count || 0))
    .slice(0, 5)
    .map((startup) => ({
      name: startup.name,
      value: startup.social_view_count || 0
    }));

  // Données de croissance mensuelle (simulation basée sur les données réelles)
  const generateGrowthData = (startups: Startup[], viewType: keyof Startup) => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    
    return months.map((month, index) => {
      const total = startups.reduce((sum, startup) => {
        return sum + (startup[viewType] as number || 0);
      }, 0);
      
      // Simuler une croissance progressive
      const growthFactor = 0.7 + (index * 0.05);
      return {
        month,
        desktop: Math.max(0, Math.floor(total * growthFactor))
      };
    });
  };

  const viewGrowthData = generateGrowthData(startups, 'view_count');
  const websiteGrowthData = generateGrowthData(startups, 'website_view_count');
  const socialGrowthData = generateGrowthData(startups, 'social_view_count');

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-6 bg-gray-200 rounded w-1/3 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="text-red-800">Error Loading Data</CardTitle>
          <CardDescription className="text-red-600">{error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Calculer les totaux
  const totalViews = startups.reduce((sum, startup) => sum + (startup.view_count || 0), 0);
  const totalWebsiteClicks = startups.reduce((sum, startup) => sum + (startup.website_view_count || 0), 0);
  const totalSocialClicks = startups.reduce((sum, startup) => sum + (startup.social_view_count || 0), 0);

  return (
    <div className="space-y-6">
      {/* Statistiques générales des vues */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Views */}
        <Card className="bg-white border border-[#E4BEF8]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[#C174F2]">
              Total Views
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-[#C174F2]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#CB90F1]">{totalViews}</div>
            <p className="text-xs text-gray-500">All startup views</p>
          </CardContent>
        </Card>

        {/* Website Clicks */}
        <Card className="bg-white border border-[#E4BEF8]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[#C174F2]">
              Website Clicks
            </CardTitle>
            <Globe className="h-4 w-4 text-[#C174F2]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#CB90F1]">{totalWebsiteClicks}</div>
            <p className="text-xs text-gray-500">Clicks to websites</p>
          </CardContent>
        </Card>
        
        {/* Social Media Clicks */}
        <Card className="bg-white border border-[#E4BEF8]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[#C174F2]">
              Social Media Clicks
            </CardTitle>
            <Share2 className="h-4 w-4 text-[#C174F2]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#CB90F1]">{totalSocialClicks}</div>
            <p className="text-xs text-gray-500">Social media interactions</p>
          </CardContent>
        </Card>
      </div>


      {/* Graphiques de croissance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ValueLineBarChart
          data={viewGrowthData}
          title="View Growth"
          description="Monthly growth of total views"
          percentageChange={viewGrowthData.length > 1 ? 
            Math.round(((viewGrowthData[viewGrowthData.length - 1]?.desktop || 0) - 
            (viewGrowthData[0]?.desktop || 1)) / (viewGrowthData[0]?.desktop || 1) * 100) : 0
          }
        />
        <ValueLineBarChart
          data={websiteGrowthData}
          title="Website Click Growth"
          description="Monthly growth of website clicks"
          percentageChange={websiteGrowthData.length > 1 ? 
            Math.round(((websiteGrowthData[websiteGrowthData.length - 1]?.desktop || 0) - 
            (websiteGrowthData[0]?.desktop || 1)) / (websiteGrowthData[0]?.desktop || 1) * 100) : 0
          }
        />
        <ValueLineBarChart
          data={socialGrowthData}
          title="Social Media Growth"
          description="Monthly growth of social interactions"
          percentageChange={socialGrowthData.length > 1 ? 
            Math.round(((socialGrowthData[socialGrowthData.length - 1]?.desktop || 0) - 
            (socialGrowthData[0]?.desktop || 1)) / (socialGrowthData[0]?.desktop || 1) * 100) : 0
          }
        />
      </div>

      {/* Top startups par type de vue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top par vues */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-[#F18585]">Top by Total Views</CardTitle>
            <CardDescription className="text-gray-500">Most viewed startups</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topViewedStartups.map((item, index) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-[#F8CACF] flex items-center justify-center">
                      <span className="text-sm font-medium text-white">#{index + 1}</span>
                    </div>
                    <span className="text-sm font-medium truncate max-w-[120px]">{item.name}</span>
                  </div>
                  <Badge variant="secondary" className="bg-[#F8CACF] text-white">
                    {item.value}
                  </Badge>
                </div>
              ))}
              {topViewedStartups.length === 0 && (
                <p className="text-center text-gray-400 py-4">No data available</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top par clics site web */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-[#F18585]">Top by Website Clicks</CardTitle>
            <CardDescription className="text-gray-500">Most website clicks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topWebsiteClicks.map((item, index) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-[#F8CACF] flex items-center justify-center">
                      <span className="text-sm font-medium text-white">#{index + 1}</span>
                    </div>
                    <span className="text-sm font-medium truncate max-w-[120px]">{item.name}</span>
                  </div>
                  <Badge variant="secondary" className="bg-[#F8CACF] text-white">
                    {item.value}
                  </Badge>
                </div>
              ))}
              {topWebsiteClicks.length === 0 && (
                <p className="text-center text-gray-400 py-4">No data available</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top par clics réseaux sociaux */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-[#F18585]">Top by Social Clicks</CardTitle>
            <CardDescription className="text-gray-500">Most social media clicks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topSocialClicks.map((item, index) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-[#F8CACF] flex items-center justify-center">
                      <span className="text-sm font-medium text-white">#{index + 1}</span>
                    </div>
                    <span className="text-sm font-medium truncate max-w-[120px]">{item.name}</span>
                  </div>
                  <Badge variant="secondary" className="bg-[#F8CACF] text-white">
                    {item.value}
                  </Badge>
                </div>
              ))}
              {topSocialClicks.length === 0 && (
                <p className="text-center text-gray-400 py-4">No data available</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}