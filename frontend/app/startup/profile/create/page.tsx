"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/config";
import {
  Save,
  X,
  User,
  Camera,
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";


interface FounderProfile {
  name: string;
  email: string;
  phone?: string;
  role?: string;
  bio?: string;
  linkedin_url?: string;
  profile_image?: string;
}

export default function CreateFounderProfilePage() {
  const { user, token, updateProfile } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [validationErrors, setValidationErrors] = useState<{[key: string]: boolean}>({});
  const [profileData, setProfileData] = useState<FounderProfile>({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    role: "Founder",
    bio: "",
    linkedin_url: "",
    profile_image: "",
  });

  const steps = [
    {
      title: "Basic Information",
      description: "Tell us your name, email and phone number",
      fields: ["name", "email", "phone"]
    },
    {
      title: "Profile Picture",
      description: "Add a profile picture (optional)",
      fields: ["profile_image"]
    },
    {
      title: "Professional Details",
      description: "Share your LinkedIn and professional background",
      fields: ["linkedin_url", "bio"]
    }
  ];


  const convertFileToBase64 = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  }, []);

  const updateProfileField = useCallback((field: keyof FounderProfile, value: string) => {
    setProfileData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleImageUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB.');
      return;
    }

    try {
      setUploadingImage(true);
      setError(null);

      const base64String = await convertFileToBase64(file);
      updateProfileField('profile_image', base64String);
    } catch {
      setError('Failed to process image. Please try again.');
    } finally {
      setUploadingImage(false);
    }
  }, [convertFileToBase64, updateProfileField]);


  const handleNext = useCallback(() => {
    // Inline validation to avoid dependency issues
    let canProceed = true;
    const errors: {[key: string]: boolean} = {};

    if (currentStep === 0) {
      if (!profileData.name || profileData.name.trim() === '') {
        errors.name = true;
        canProceed = false;
      }
      if (!profileData.email || profileData.email.trim() === '') {
        errors.email = true;
        canProceed = false;
      }
    }

    setValidationErrors(errors);

    if (canProceed) {
      if (currentStep < steps.length - 1) {
        setCurrentStep(currentStep + 1);
        setError(null);
        setValidationErrors({});
      }
    } else {
      setError("Please fill in all required fields.");
    }
  }, [currentStep, steps.length, profileData.name, profileData.email]);

  const handlePrev = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setError(null);
      setValidationErrors({});
    }
  }, [currentStep]);

  const clearFieldError = useCallback((fieldName: string) => {
    setValidationErrors(prev => {
      if (prev[fieldName]) {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      }
      return prev;
    });
  }, []);

  const handleCreateProfile = async () => {
    // Validate required fields one more time
    if (!profileData.name || !profileData.email) {
      setError("Name and email are required.");
      return;
    }

    try {
      setLoading(true);
      setError(null);


      // Create the founder profile WITHOUT startup_id (independent profile)
      const founderData = {
        startup_id: null, // No startup association initially
        name: profileData.name,
        email: profileData.email,
        phone: profileData.phone || null,
        role: profileData.role || "Founder",
        bio: profileData.bio || null,
        linkedin_url: profileData.linkedin_url || null,
        profile_image: profileData.profile_image || null,
      };

      const founderResponse = await fetch(API_BASE_URL + '/founders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(founderData)
      });

      if (!founderResponse.ok) {
        const errorData = await founderResponse.json();
        throw new Error(errorData.detail || "Failed to create founder profile");
      }

      const founderResult = await founderResponse.json();

      // Update user with founder_id
      const userUpdateSuccess = await updateProfile({
        founder_id: founderResult.id,
        role: "founder",
        profile_image: profileData.profile_image || undefined
      });

      if (!userUpdateSuccess) {
        throw new Error("Failed to link founder profile to user");
      }

      // Redirect to founder profile page (no startup created)
      router.push(`/startup/profile?founder_id=${founderResult.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create founder profile");
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Full Name *
              </label>
              <Input
                value={profileData.name}
                onChange={(e) => {
                  updateProfileField('name', e.target.value);
                  clearFieldError('name');
                }}
                placeholder="Enter your full name"
                className={`h-11 ${validationErrors.name ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
              />
              {validationErrors.name && (
                <p className="text-sm text-red-600">Full name is required</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Email Address *
              </label>
              <Input
                type="email"
                value={profileData.email}
                onChange={(e) => {
                  updateProfileField('email', e.target.value);
                  clearFieldError('email');
                }}
                placeholder="your.email@example.com"
                className={`h-11 ${validationErrors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
              />
              {validationErrors.email && (
                <p className="text-sm text-red-600">Email address is required</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Phone Number
              </label>
              <Input
                type="tel"
                value={profileData.phone}
                onChange={(e) => updateProfileField('phone', e.target.value)}
                placeholder="+1 (555) 123-4567"
                className="h-11"
              />
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Profile Picture (Optional)</label>
              <div className="flex flex-col items-center space-y-4">
                <div className="relative">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#F18585] to-[#CB90F1] flex items-center justify-center overflow-hidden relative">
                    {profileData.profile_image ? (
                      <Image
                        src={profileData.profile_image}
                        alt="Profile"
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <User className="h-10 w-10 text-white" />
                    )}
                  </div>
                  <label
                    htmlFor="profile-image"
                    className="absolute -bottom-1 -right-1 w-8 h-8 bg-white border-2 border-gray-200 rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    {uploadingImage ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#CB90F1] border-t-transparent" />
                    ) : (
                      <Camera className="h-4 w-4 text-gray-600" />
                    )}
                  </label>
                  <input
                    id="profile-image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    disabled={uploadingImage}
                  />
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600 mb-1">
                    Upload a profile photo to personalize your account
                  </p>
                  <p className="text-xs text-gray-500">
                    Max 5MB - JPG, PNG, WebP formats supported
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                LinkedIn Profile
              </label>
              <Input
                value={profileData.linkedin_url}
                onChange={(e) => updateProfileField('linkedin_url', e.target.value)}
                placeholder="linkedin.com/in/yourprofile"
                className="h-11"
              />
              <p className="text-xs text-gray-500">
                Will be prefixed with https:// automatically
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Professional Biography
              </label>
              <Textarea
                value={profileData.bio}
                onChange={(e) => updateProfileField('bio', e.target.value)}
                placeholder="Tell us about your background, expertise, and what drives you as an entrepreneur..."
                rows={4}
                className="resize-none"
              />
              <p className="text-xs text-gray-500">
                Share your professional journey and vision
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((_, index) => (
              <div key={index} className={`flex items-center ${index < steps.length - 1 ? 'flex-1' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  index <= currentStep
                    ? 'bg-gradient-to-br from-[#F18585] to-[#CB90F1] text-white'
                    : 'bg-gray-200 text-gray-600'
                }`}>
                  {index + 1}
                </div>
                {index < steps.length - 1 && (
                  <div className={`flex-1 h-1 mx-3 rounded ${
                    index < currentStep ? 'bg-gradient-to-r from-[#F18585] to-[#CB90F1]' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {steps[currentStep].title}
          </h2>
          <p className="text-gray-600 text-sm">
            {steps[currentStep].description}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Step Content with Animation */}
        <div className="mb-8 min-h-[300px]">
          <div
            key={currentStep}
            className="animate-in slide-in-from-right-4 duration-300"
          >
            {renderStep()}
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex gap-4">
          {currentStep > 0 && (
            <Button
              variant="outline"
              onClick={handlePrev}
              className="flex-1 h-11"
              disabled={loading}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          )}

          {currentStep < steps.length - 1 ? (
            <Button
              onClick={handleNext}
              className="flex-1 h-11 bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white"
              disabled={currentStep === 0 && (!profileData.name || !profileData.email)}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button
              onClick={handleCreateProfile}
              className="flex-1 h-11 bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white"
              disabled={loading || !profileData.name || !profileData.email}
            >
              {loading ? (
                <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {loading ? 'Creating...' : 'Create Profile'}
            </Button>
          )}
        </div>

        {/* Cancel Button */}
        <div className="mt-4">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="w-full text-gray-500 hover:text-gray-700"
            disabled={loading}
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
