"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/contexts/AuthContext";
import {
  Save,
  X,
  Users,
  UserPlus,
  Search,
  ArrowLeft,
  ArrowRight,
  Building2,
  Globe,
  FileText,
  Star,
  Upload,
  Check
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { API_BASE_URL } from '@/lib/config';

interface User {
  id: number;
  name: string;
  email: string;
}

interface StartupFormData {
  name: string;
  email: string;
  description?: string;
  website_url?: string;
  social_media_url?: string;
  project_status?: string;
  needs?: string;
  sector?: string;
  maturity?: string;
  legal_status?: string;
  address?: string;
  phone?: string;
  is_featured: boolean;
  logo?: string;
}

interface TeamMember {
  name: string;
  email: string;
  role: string;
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

const ROLES = [
  "Co-Founder", "CTO", "CMO", "CFO", "Lead Developer", "Designer", "Marketing Manager", "Other"
];

export default function CreateStartupPage() {
  const { token } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchEmail, setSearchEmail] = useState("");
  const [searchingUser, setSearchingUser] = useState(false);
  const [foundUser, setFoundUser] = useState<User | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<StartupFormData>({
    name: "",
    email: "",
    description: "",
    website_url: "",
    social_media_url: "",
    project_status: "Active",
    needs: "",
    sector: "Technology",
    maturity: "Idea",
    legal_status: "",
    address: "",
    phone: "",
    is_featured: false,
    logo: ""
  });

  const totalSteps = 4;

  const steps = [
    { id: 1, title: "Basic Info", description: "Name, email, and core details" },
    { id: 2, title: "Business Details", description: "Legal status, sector, and maturity" },
    { id: 3, title: "Online Presence", description: "Website, social media, and branding" },
    { id: 4, title: "Team & Launch", description: "Team members and final details" }
  ];

  const canProceedToNextStep = () => {
    switch (currentStep) {
      case 1:
        return formData.name.trim() && formData.email.trim() && formData.description?.trim();
      case 2:
        return formData.sector && formData.maturity && formData.project_status;
      case 3:
        return true; // Optional fields
      case 4:
        return true; // Team is optional
      default:
        return false;
    }
  };

  const nextStep = () => {
    if (currentStep < totalSteps && canProceedToNextStep()) {
      setCurrentStep(currentStep + 1);
      setError(null);
    } else {
      setError("Please fill in all required fields before proceeding.");
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setError(null);
    }
  };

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

  // Add team member
  const addTeamMember = (userData: User, role: string = "Co-Founder") => {
    // Check if user is already added
    const existing = teamMembers.find(m => m.email === userData.email);
    if (existing) {
      setError("This user is already added to the team");
      return;
    }

    const newMember: TeamMember = {
      name: userData.name,
      email: userData.email,
      role: role
    };

    setTeamMembers([...teamMembers, newMember]);
    setSearchEmail("");
    setFoundUser(null);
    setError(null);
  };

  // Remove team member
  const removeTeamMember = (email: string) => {
    setTeamMembers(teamMembers.filter(m => m.email !== email));
  };

  // Update team member role
  const updateTeamMemberRole = (email: string, newRole: string) => {
    setTeamMembers(teamMembers.map(m =>
      m.email === email ? { ...m, role: newRole } : m
    ));
  };

  const handleCreateStartup = async () => {
    if (!formData.name || !formData.email) {
      setError("Please fill in all required fields");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Normalize the website URL before sending
      const normalizedFormData = {
        ...formData,
        website_url: normalizeUrl(formData.website_url || ''),
        social_media_url: normalizeUrl(formData.social_media_url || '')
      };

      console.log("=== DEBUG CREATE STARTUP ===");
      console.log("Creating startup with data:", normalizedFormData);

      const response = await fetch(`${API_BASE_URL}/startups`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(normalizedFormData)
      });

      if (!response.ok) {
        if (response.status === 400 || response.status === 422 || response.status === 500) {
          const errorData = await response.json();
          throw new Error(errorData.detail || "Validation error");
        }
        throw new Error(`Failed to create startup: ${response.status}`);
      }

      const createdStartup = await response.json();
      console.log("Startup created:", createdStartup);

      // Add team members if any
      if (teamMembers.length > 0) {
        console.log("Adding team members:", teamMembers);

        for (const member of teamMembers) {
          try {
            const founderData = {
              startup_id: createdStartup.id,
              name: member.name,
              email: member.email,
              role: member.role
            };

            const founderResponse = await fetch(`${API_BASE_URL}/founders`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
              },
              body: JSON.stringify(founderData)
            });

            if (!founderResponse.ok) {
              console.error(`Failed to add founder ${member.email}:`, founderResponse.status);
              // Continue with other members even if one fails
            } else {
              console.log(`Added founder: ${member.email}`);
            }
          } catch (err) {
            console.error(`Error adding founder ${member.email}:`, err);
            // Continue with other members
          }
        }
      }

      // Redirect to profile page
      router.push('/startup/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create startup");
    } finally {
      setLoading(false);
    }
  };

  // Render step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <FileText className="h-12 w-12 text-[#CB90F1] mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Basic Information</h2>
              <p className="text-gray-600">Let&apos;s start with the essential details about your project</p>
            </div>

            <div className="grid gap-6">
              <div className="grid gap-3">
                <label className="text-lg font-semibold text-gray-900">Project Name *</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="Enter your project name"
                  className="text-lg p-4 h-14"
                />
              </div>

              <div className="grid gap-3">
                <label className="text-lg font-semibold text-gray-900">Contact Email *</label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  placeholder="contact@yourproject.com"
                  className="text-lg p-4 h-14"
                />
              </div>

              <div className="grid gap-3">
                <label className="text-lg font-semibold text-gray-900">Project Description *</label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Describe your project, its mission, and what makes it unique..."
                  rows={6}
                  className="text-base p-4 resize-none"
                />
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <Building2 className="h-12 w-12 text-[#F18585] mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Business Details</h2>
              <p className="text-gray-600">Tell us about your business structure and market position</p>
            </div>

            <div className="grid gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <label className="text-lg font-semibold text-gray-900">Sector *</label>
                  <Select value={formData.sector} onValueChange={(value) => setFormData({...formData, sector: value})}>
                    <SelectTrigger className="h-14 text-base">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SECTORS.map(sector => (
                        <SelectItem key={sector} value={sector}>{sector}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-3">
                  <label className="text-lg font-semibold text-gray-900">Maturity Stage *</label>
                  <Select value={formData.maturity} onValueChange={(value) => setFormData({...formData, maturity: value})}>
                    <SelectTrigger className="h-14 text-base">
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <label className="text-lg font-semibold text-gray-900">Project Status *</label>
                  <Select value={formData.project_status} onValueChange={(value) => setFormData({...formData, project_status: value})}>
                    <SelectTrigger className="h-14 text-base">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROJECT_STATUS.map(status => (
                        <SelectItem key={status} value={status}>{status}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-3">
                  <label className="text-lg font-semibold text-gray-900">Legal Status</label>
                  <Input
                    value={formData.legal_status}
                    onChange={(e) => setFormData({...formData, legal_status: e.target.value})}
                    placeholder="SAS, SARL, Auto-entrepreneur, etc."
                    className="text-base p-4 h-14"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="grid gap-3">
                  <label className="text-lg font-semibold text-gray-900">Phone Number</label>
                  <Input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    placeholder="+33 1 23 45 67 89"
                    className="text-base p-4 h-14"
                  />
                </div>

                <div className="grid gap-3">
                  <label className="text-lg font-semibold text-gray-900">Address</label>
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({...formData, address: e.target.value})}
                    placeholder="Your business address"
                    className="text-base p-4 h-14"
                  />
                </div>
              </div>

              <div className="grid gap-3">
                <label className="text-lg font-semibold text-gray-900">Current Needs & Requirements</label>
                <Textarea
                  value={formData.needs}
                  onChange={(e) => setFormData({...formData, needs: e.target.value})}
                  placeholder="What are you looking for? (funding, talent, partnerships, mentorship, etc.)"
                  rows={4}
                  className="text-base p-4 resize-none"
                />
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <Globe className="h-12 w-12 text-[#CB90F1] mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Online Presence</h2>
              <p className="text-gray-600">Connect your digital presence and branding</p>
            </div>

            <div className="grid gap-6">
              <div className="grid gap-3">
                <label className="text-lg font-semibold text-gray-900">Website URL</label>
                <Input
                  value={formData.website_url}
                  onChange={(e) => setFormData({...formData, website_url: e.target.value})}
                  placeholder="https://yourproject.com"
                  className="text-base p-4 h-14"
                />
                <p className="text-sm text-gray-500">
                  URL will be automatically prefixed with https:// if needed
                </p>
              </div>

              <div className="grid gap-3">
                <label className="text-lg font-semibold text-gray-900">Social Media URL</label>
                <Input
                  value={formData.social_media_url}
                  onChange={(e) => setFormData({...formData, social_media_url: e.target.value})}
                  placeholder="https://linkedin.com/company/yourproject"
                  className="text-base p-4 h-14"
                />
                <p className="text-sm text-gray-500">
                  LinkedIn, Twitter, Instagram, or your main social platform
                </p>
              </div>

              <div className="grid gap-3">
                <label className="text-lg font-semibold text-gray-900">Project Logo</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-[#CB90F1] transition-colors">
                  <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-600 mb-2">Upload your project logo</p>
                  <p className="text-sm text-gray-500">PNG, JPG or SVG (max 2MB)</p>
                  <Button variant="outline" className="mt-4">
                    Choose File
                  </Button>
                </div>
                <p className="text-sm text-gray-500">
                  Optional: Your logo will be displayed on your project card and profile
                </p>
              </div>

              <div className="flex items-center gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <Star className="h-5 w-5 text-yellow-600 flex-shrink-0" />
                <div>
                  <label className="flex items-center gap-2 text-base font-semibold text-gray-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.is_featured}
                      onChange={(e) => setFormData({...formData, is_featured: e.target.checked})}
                      className="w-5 h-5 text-[#CB90F1] rounded border-gray-300 focus:ring-[#CB90F1]"
                    />
                    Feature this project
                  </label>
                  <p className="text-sm text-gray-600 ml-7">
                    Highlight this project in the featured section for increased visibility
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <Users className="h-12 w-12 text-[#F18585] mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Team & Launch</h2>
              <p className="text-gray-600">Add your team members and finalize your project</p>
            </div>

            <div className="grid gap-6">
              {/* Team Members Section */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Team Members ({teamMembers.length})</h3>

                {teamMembers.length > 0 && (
                  <div className="space-y-3 mb-6">
                    {teamMembers.map((member, index) => (
                      <div key={index} className="flex items-center justify-between p-4 bg-white rounded-lg border">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-10 h-10 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-gray-900 truncate">{member.name}</p>
                            <p className="text-sm text-gray-600 truncate">{member.email}</p>
                            <Select
                              value={member.role}
                              onValueChange={(value) => updateTeamMemberRole(member.email, value)}
                            >
                              <SelectTrigger className="h-8 text-sm mt-2 w-40">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ROLES.map(role => (
                                  <SelectItem key={role} value={role} className="text-sm">{role}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="default"
                          onClick={() => removeTeamMember(member.email)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 ml-3 px-2 py-1"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add New Member */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-900">Add Team Member</h4>
                  <div className="flex gap-3">
                    <Input
                      placeholder="Enter email address..."
                      value={searchEmail}
                      onChange={(e) => setSearchEmail(e.target.value)}
                      className="flex-1 h-12 text-base"
                      onKeyPress={(e) => e.key === 'Enter' && searchUserByEmail()}
                    />
                    <Button
                      onClick={searchUserByEmail}
                      disabled={!searchEmail.trim() || searchingUser}
                      size="lg"
                      className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white px-6"
                    >
                      {searchingUser ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  {foundUser && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center text-white font-semibold">
                            {foundUser.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-gray-900 truncate">{foundUser.name}</p>
                            <p className="text-sm text-gray-600 truncate">{foundUser.email}</p>
                          </div>
                        </div>
                        <Button
                          onClick={() => addTeamMember(foundUser)}
                          size="lg"
                          className="bg-green-600 hover:bg-green-700 text-white ml-3"
                        >
                          <UserPlus className="h-4 w-4 mr-2" />
                          Add to Team
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Project Summary */}
              <div className="bg-gradient-to-r from-[#F18585]/10 to-[#CB90F1]/10 border border-[#F18585]/20 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Summary</h3>
                <div className="grid gap-3 text-sm">
                  <div><span className="font-medium text-gray-700">Name:</span> {formData.name || "Not specified"}</div>
                  <div><span className="font-medium text-gray-700">Email:</span> {formData.email || "Not specified"}</div>
                  <div><span className="font-medium text-gray-700">Sector:</span> {formData.sector}</div>
                  <div><span className="font-medium text-gray-700">Stage:</span> {formData.maturity}</div>
                  <div><span className="font-medium text-gray-700">Status:</span> {formData.project_status}</div>
                  {formData.website_url && (
                    <div><span className="font-medium text-gray-700">Website:</span> {formData.website_url}</div>
                  )}
                  <div><span className="font-medium text-gray-700">Team Members:</span> {teamMembers.length}</div>
                  {formData.is_featured && (
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 text-yellow-600" />
                      <span className="font-medium text-yellow-700">Featured Project</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <ProtectedRoute requiredRole="founder">
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        {/* Header with Progress */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-6xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  onClick={() => router.back()}
                  className="text-gray-600 hover:text-gray-900"
                >
                  <ArrowLeft className="h-5 w-5 mr-2" />
                  Back
                </Button>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Create New Project</h1>
                  <p className="text-gray-600">Step {currentStep} of {totalSteps}</p>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="flex items-center justify-between">
              {steps.map((step, index) => (
                <div key={step.id} className="flex items-center">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all ${
                    currentStep > step.id
                      ? 'bg-green-500 border-green-500 text-white'
                      : currentStep === step.id
                      ? 'bg-gradient-to-r from-[#F18585] to-[#CB90F1] border-[#F18585] text-white'
                      : 'border-gray-300 text-gray-500'
                  }`}>
                    {currentStep > step.id ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <span className="text-sm font-semibold">{step.id}</span>
                    )}
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-20 h-1 mx-3 rounded-full transition-all ${
                      currentStep > step.id ? 'bg-green-500' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              ))}
            </div>

            {/* Step Info */}
            <div className="mt-4 text-center">
              <h2 className="text-lg font-semibold text-gray-900">{steps[currentStep - 1].title}</h2>
              <p className="text-gray-600">{steps[currentStep - 1].description}</p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-4xl mx-auto px-6 py-8">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-lg p-8">
            {renderStepContent()}
          </div>

          {/* Navigation */}
          <div className="flex justify-between items-center mt-8">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 1}
              className="px-6 py-3 text-base"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>

            <div className="flex gap-3">
              {currentStep < totalSteps ? (
                <Button
                  onClick={nextStep}
                  disabled={!canProceedToNextStep()}
                  className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white px-6 py-3 text-base"
                >
                  Next Step
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button
                  onClick={handleCreateStartup}
                  disabled={!formData.name || !formData.email || loading}
                  className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-8 py-3 text-base"
                >
                  {loading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                      Creating Project...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Create Project
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
