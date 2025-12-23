'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';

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

export function StartupViewStats() {
  const { user } = useAuth();
  const [startups, setStartups] = useState<Startup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStartups = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch all startups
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
    }
  }, [user, fetchStartups]);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Views</h3>
        <p className="text-gray-600">Loading view statistics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Views</h3>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  if (startups.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Views</h3>
        <p className="text-gray-600">No view statistics available for your projects.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Views</h3>
      
      {startups.map((startup) => (
        <div key={startup.id} className="space-y-4 mb-6 last:mb-0">
          <h4 className="font-medium text-gray-800">{startup.name}</h4>
          <div className="grid grid-cols-3 gap-4">
            <div className="border rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{startup.view_count || 0}</div>
              <div className="text-sm text-gray-600">Total Views</div>
            </div>
            
            <div className="border rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{startup.website_view_count || 0}</div>
              <div className="text-sm text-gray-600">Website Clicks</div>
            </div>
            
            <div className="border rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">{startup.social_view_count || 0}</div>
              <div className="text-sm text-gray-600">Social Media Clicks</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}