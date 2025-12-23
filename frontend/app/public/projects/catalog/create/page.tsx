"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileText, Building2, Users, ArrowLeft, ArrowRight, CheckCircle, UserPlus, Search, Star, Loader2, Rocket } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";

import { API_BASE_URL } from '@/lib/config';

const SECTORS = [
  "Technology", "HealthTech", "FinTech", "EdTech", "GreenTech", 
  "E-commerce", "Media", "Gaming", "Fashion", "Food & Beverage",
  "Transportation", "Real Estate", "Energy", "Manufacturing",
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

interface TeamMember {
  name: string;
  email: string;
  role: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

export default function VisitorCreateProjectPage() {
  const router = useRouter();
  const { user, token, refreshUser } = useAuth();
  const { success: showSuccessToast, error: showErrorToast, warning: showWarningToast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 5;
  const [loading, setLoading] = useState(false);
  const [error] = useState(""); // eslint-disable-line @typescript-eslint/no-unused-vars

  // Form data
  const [formData, setFormData] = useState({
    name: "",
    email: user?.email || "",
    description: "",
    website_url: "",
    social_media_url: "",
    project_status: "Active",
    needs: "",
    sector: "",
    maturity: "",
    legal_status: "",
    address: "",
    phone: "",
    is_featured: false,
  });

  // Team management
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [searchEmail, setSearchEmail] = useState("");
  const [foundUser, setFoundUser] = useState<User | null>(null);
  const [searchingUser, setSearchingUser] = useState(false);

  // Auto-populate email when user is available
  useEffect(() => {
    if (user?.email && !formData.email) {
      setFormData(prev => ({ ...prev, email: user.email }));
    }
  }, [user, formData.email]);

  // Check if user is authenticated
  useEffect(() => {
    if (!user) {
      router.push('/login?redirect=/public/projects/catalog/create');
    }
  }, [user, router]);

  const steps = [
    { id: 1, title: "Basic Info", icon: FileText },
    { id: 2, title: "Project Details", icon: Building2 },
    { id: 3, title: "Preferences", icon: Star },
    { id: 4, title: "Team", icon: Users },
    { id: 5, title: "Review", icon: CheckCircle },
  ];

  // Search for users to add to team
  const searchUser = async () => {
    if (!searchEmail.trim() || !token) return;
    
    setSearchingUser(true);
    setFoundUser(null);

    try {
      const response = await fetch(`${API_BASE_URL}/users/search?email=${encodeURIComponent(searchEmail)}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });

      if (response.ok) {
        const userData = await response.json();
        setFoundUser(userData);
      } else if (response.status === 404) {
        showWarningToast("User not found", "No user found with this email address");
      } else {
        throw new Error(`Search failed: ${response.status}`);
      }
    } catch (err) {
      showErrorToast("Search failed", err instanceof Error ? err.message : "Failed to search user");
      setFoundUser(null);
    } finally {
      setSearchingUser(false);
    }
  };

  // Add team member
  const addTeamMember = (userData: User) => {
    if (teamMembers.some(member => member.email === userData.email)) {
      showWarningToast("Already in team", "This user is already in the team");
      return;
    }

    if (userData.email === user?.email) {
      showWarningToast("Cannot add yourself", "You cannot add yourself to the team");
      return;
    }

    const newMember: TeamMember = {
      name: userData.name,
      email: userData.email,
      role: "Co-Founder"
    };

    setTeamMembers(prev => [...prev, newMember]);
    setSearchEmail("");
    setFoundUser(null);
    showSuccessToast("Team member added", `${userData.name} has been added to your team`);
  };

  // Remove team member
  const removeTeamMember = (email: string) => {
    setTeamMembers(prev => prev.filter(member => member.email !== email));
  };

  // Update team member role
  const updateTeamMemberRole = (email: string, newRole: string) => {
    setTeamMembers(prev => 
      prev.map(member => 
        member.email === email ? { ...member, role: newRole } : member
      )
    );
  };

  // Handle form submission
  const handleSubmit = async () => {
    if (!user || !token) {
      showErrorToast("Authentication required", "You must be logged in to create a project");
      return;
    }

    setLoading(true);

    try {
      // Create startup using the visitor-create endpoint
      const response = await fetch(`${API_BASE_URL}/startups/visitor-create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to create startup: ${response.status}`);
      }

      const createdStartup = await response.json();
      console.log("Startup created:", createdStartup);

      // Add team members if any
      if (teamMembers.length > 0) {
        console.log("Adding team members:", teamMembers);
        
        const founderPromises = teamMembers.map(async (member) => {
          try {
            const founderData = {
              startup_id: createdStartup.id,
              name: member.name,
              email: member.email,
              role: member.role || "Team Member"
            };

            console.log(`Adding founder: ${member.email}`, founderData);
            console.log("API URL:", `${API_BASE_URL}/founders`);

            const founderResponse = await fetch(`${API_BASE_URL}/founders`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
              },
              body: JSON.stringify(founderData)
            });

            console.log(`Response status for ${member.email}:`, founderResponse.status);

            if (!founderResponse.ok) {
              const responseText = await founderResponse.text();
              console.error(`Error response text for ${member.email}:`, responseText);
              
              let errorData;
              try {
                errorData = JSON.parse(responseText);
              } catch {
                errorData = { detail: responseText };
              }
              
              console.error(`Failed to add founder ${member.email}:`, errorData);
              return { success: false, email: member.email, error: errorData };
            } else {
              const result = await founderResponse.json();
              console.log(`Successfully added founder: ${member.email}`, result);
              return { success: true, email: member.email, result };
            }
          } catch (err) {
            console.error(`Error adding founder ${member.email}:`, err);
            return { success: false, email: member.email, error: err };
          }
        });

        // Wait for all founder additions to complete
        const founderResults = await Promise.all(founderPromises);
        const failedFounders = founderResults.filter(r => !r.success);
        
        if (failedFounders.length > 0) {
          console.warn("Some founders failed to be added:", failedFounders);
        }
        
        console.log("Founder addition results:", founderResults);
      }

      // Show success message and redirect
      // Refresh user data to update role from visitor to founder
      await refreshUser();
      
      showSuccessToast(
        "🎉 Congratulations!",
        "Your project has been created successfully. You are now a founder!",
        6000
      );
      
      // Delay navigation slightly to let user see the toast
      setTimeout(() => {
        router.push('/startup/profile');
      }, 1500);
    } catch (err) {
      showErrorToast(
        "Creation Failed",
        err instanceof Error ? err.message : "Failed to create startup"
      );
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
              <p className="text-gray-600">Let&apos;s start with the essentials of your project</p>
            </div>
            
            <div className="grid gap-6">
              <div>
                <Label htmlFor="name" className="text-base font-medium text-gray-900 mb-2 block">
                  Project Name *
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="Your amazing project name"
                  className="h-12 text-base"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="email" className="text-base font-medium text-gray-900 mb-2 block">
                  Contact Email *
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  placeholder="contact@yourproject.com"
                  className="h-12 text-base"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="description" className="text-base font-medium text-gray-900 mb-2 block">
                  Project Description *
                </Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Describe your project in a few sentences..."
                  rows={4}
                  className="text-base resize-none"
                  required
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
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Project Details</h2>
              <p className="text-gray-600">Tell us more about your project&apos;s specifics</p>
            </div>
            
            <div className="grid gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="sector" className="text-base font-medium text-gray-900 mb-2 block">
                    Sector *
                  </Label>
                  <Select value={formData.sector} onValueChange={(value) => setFormData({...formData, sector: value})}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Select sector" />
                    </SelectTrigger>
                    <SelectContent>
                      {SECTORS.map((sector) => (
                        <SelectItem key={sector} value={sector}>{sector}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="maturity" className="text-base font-medium text-gray-900 mb-2 block">
                    Project Stage *
                  </Label>
                  <Select value={formData.maturity} onValueChange={(value) => setFormData({...formData, maturity: value})}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Select stage" />
                    </SelectTrigger>
                    <SelectContent>
                      {MATURITY_STAGES.map((stage) => (
                        <SelectItem key={stage} value={stage}>{stage}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div>
                <Label htmlFor="project_status" className="text-base font-medium text-gray-900 mb-2 block">
                  Current Status
                </Label>
                <Select value={formData.project_status} onValueChange={(value) => setFormData({...formData, project_status: value})}>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROJECT_STATUS.map((status) => (
                      <SelectItem key={status} value={status}>{status}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="website_url" className="text-base font-medium text-gray-900 mb-2 block">
                  Website URL
                </Label>
                <Input
                  id="website_url"
                  type="url"
                  value={formData.website_url}
                  onChange={(e) => setFormData({...formData, website_url: e.target.value})}
                  placeholder="https://yourproject.com"
                  className="h-12 text-base"
                />
              </div>
              
              <div>
                <Label htmlFor="needs" className="text-base font-medium text-gray-900 mb-2 block">
                  What do you need help with?
                </Label>
                <Textarea
                  id="needs"
                  value={formData.needs}
                  onChange={(e) => setFormData({...formData, needs: e.target.value})}
                  placeholder="Funding, mentorship, technical expertise, partnerships..."
                  rows={3}
                  className="text-base resize-none"
                />
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <Star className="h-12 w-12 text-[#F18585] mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Project Preferences</h2>
              <p className="text-gray-600">Customize how your project appears in the catalog</p>
            </div>
            
            <div className="space-y-6">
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
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Build Your Team</h2>
              <p className="text-gray-600">Add your team members and co-founders</p>
            </div>
            
            <div className="grid gap-6">
              {/* Team Members Section */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Team Members ({teamMembers.length})</h3>
                
                {teamMembers.length > 0 && (
                  <div className="space-y-3 mb-6">
                    {teamMembers.map((member, index) => (
                      <div key={index} className="flex items-center justify-between p-4 bg-white rounded-lg border">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full flex items-center justify-center text-white font-semibold">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{member.name}</p>
                            <p className="text-sm text-gray-600">{member.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Select 
                            value={member.role} 
                            onValueChange={(value) => updateTeamMemberRole(member.email, value)}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {ROLES.map((role) => (
                                <SelectItem key={role} value={role}>{role}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            variant="outline"
                            onClick={() => removeTeamMember(member.email)}
                            className="text-red-600 hover:text-red-800 hover:bg-red-50"
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Team Member */}
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <Input
                        value={searchEmail}
                        onChange={(e) => setSearchEmail(e.target.value)}
                        placeholder="Enter team member's email"
                        className="h-12"
                        onKeyPress={(e) => e.key === 'Enter' && searchUser()}
                      />
                    </div>
                    <Button
                      onClick={searchUser}
                      disabled={!searchEmail.trim() || searchingUser}
                      className="h-12 px-6"
                    >
                      {searchingUser ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                    </Button>
                  </div>

                  {foundUser && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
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
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Review & Launch</h2>
              <p className="text-gray-600">Review your project details before launching</p>
            </div>
            
            <div className="grid gap-6">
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

              {/* Important Notice */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
                <div className="flex items-start gap-3">
                  <Rocket className="h-6 w-6 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-blue-900 mb-2">Ready to become a founder?</h4>
                    <p className="text-blue-700 text-sm">
                      By creating this project, your account will be automatically upgraded to founder status. 
                      You&apos;ll gain access to founder features including project management, team collaboration, 
                      and investment opportunities.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.name && formData.email && formData.description;
      case 2:
        return formData.sector && formData.maturity;
      case 3:
        return true; // Preferences are optional
      case 4:
        return true; // Team members are optional
      case 5:
        return true; // Review step
      default:
        return false;
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-[#CB90F1]" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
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
                      ? 'bg-[#CB90F1] border-[#CB90F1] text-white'
                      : 'border-gray-300 text-gray-400'
                }`}>
                  {currentStep > step.id ? (
                    <CheckCircle className="h-5 w-5" />
                  ) : (
                    <step.icon className="h-5 w-5" />
                  )}
                </div>
                <span className={`ml-3 text-sm font-medium transition-all ${
                  currentStep >= step.id ? 'text-gray-900' : 'text-gray-400'
                }`}>
                  {step.title}
                </span>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-4 transition-all ${
                    currentStep > step.id ? 'bg-green-500' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="bg-white shadow-lg border-0">
              <CardContent className="p-8">
                {error && (
                  <Alert className="mb-6 border-red-200 bg-red-50">
                    <AlertDescription className="text-red-800">
                      {error}
                    </AlertDescription>
                  </Alert>
                )}

                {renderStepContent()}

                {/* Navigation Buttons */}
                <div className="flex items-center justify-between mt-8 pt-6 border-t">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
                    disabled={currentStep === 1}
                    className="flex items-center gap-2"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </Button>

                  {currentStep < totalSteps ? (
                    <Button
                      onClick={() => setCurrentStep(currentStep + 1)}
                      disabled={!canProceed()}
                      className="flex items-center gap-2 bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90"
                    >
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      onClick={handleSubmit}
                      disabled={loading || !canProceed()}
                      className="flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-8"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Creating Project...
                        </>
                      ) : (
                        <>
                          <Rocket className="h-4 w-4" />
                          Launch Project
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
