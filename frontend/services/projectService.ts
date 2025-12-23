import { API_BASE_URL } from '@/lib/config';

interface Project {
  id: number;
  name: string;
  description: string;
  sector: string;
  maturity: string;
  is_featured: boolean;
  project_status: string;
  created_at: string;
  view_count: number;
  website_view_count: number;
  social_view_count: number;
}

interface FounderProject extends Project {
  founders: Array<{
    name: string;
    email: string;
    role: string;
  }>;
}

interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  last_login?: string;
  profile_image?: string;
  founder_id?: number;
  investor_id?: number;
  partner_id?: number;
}

interface Founder {
  id: number;
  startup_id: number;
  name: string;
  email: string;
  phone: string;
  role: string;
  bio: string;
  linkedin_url: string;
  profile_image: string;
}

interface Startup {
  id: number;
  name: string;
  legal_status: string;
  address: string;
  email: string;
  phone: string;
  description: string;
  website_url: string;
  social_media_url: string;
  project_status: string;
  needs: string;
  sector: string;
  maturity: string;
  is_featured: boolean;
  logo: string;
  website_view_count: number;
  view_count: number;
  social_view_count: number;
  created_at: string;
  updated_at: string;
  founders: Array<{
    name: string;
    email: string;
    role: string;
  }>;
}

export const fetchFounderProjects = async (token: string): Promise<FounderProject[]> => {
  try {
    // First, get the user's founder ID from the /me endpoint
    const userResponse = await fetch(`${API_BASE_URL}/me`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!userResponse.ok) {
      const errorText = await userResponse.text();
      throw new Error(`Failed to fetch user data: ${userResponse.status} ${errorText}`);
    }

    const userData: User = await userResponse.json();

    // Check if user is a founder
    if (userData.role !== 'founder' || !userData.founder_id) {
      throw new Error('User is not a founder or founder ID not found');
    }

    // Get the founder details to find the startup ID
    const founderResponse = await fetch(`${API_BASE_URL}/founders/${userData.founder_id}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!founderResponse.ok) {
      const errorText = await founderResponse.text();
      throw new Error(`Failed to fetch founder data: ${founderResponse.status} ${errorText}`);
    }

    const founderData: Founder = await founderResponse.json();

    // If founder has a startup, fetch the startup details
    if (founderData.startup_id) {
      const startupResponse = await fetch(`${API_BASE_URL}/startups/${founderData.startup_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!startupResponse.ok) {
        const errorText = await startupResponse.text();
        throw new Error(`Failed to fetch startup data: ${startupResponse.status} ${errorText}`);
      }

      const startupData: Startup = await startupResponse.json();

      // Return the startup data with view counts
      return [{
        id: startupData.id,
        name: startupData.name,
        description: startupData.description,
        sector: startupData.sector,
        maturity: startupData.maturity,
        is_featured: startupData.is_featured,
        project_status: startupData.project_status,
        created_at: startupData.created_at,
        view_count: startupData.view_count || 0,
        website_view_count: startupData.website_view_count || 0,
        social_view_count: startupData.social_view_count || 0,
        founders: startupData.founders || []
      }];
    }

    // If no startup found, return empty array
    return [];
  } catch (error) {
    console.error('Error fetching founder projects:', error);
    throw error;
  }
};
