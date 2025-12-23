"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/lib/config";
import {
  Save,
  Edit,
  X,
  Camera,
  Building2,
  Mail,
  Phone,
  MapPin,
  ArrowLeft,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

interface InvestorData {
  id: number;
  name: string;
  email: string;
  phone?: string;
  legal_status?: string;
  address?: string;
  description?: string;
  investor_type?: string;
  investment_focus?: string;
  logo?: string;
  created_at: string;
  updated_at: string;
}

export default function InvestorProfilePage() {
  const { user, token, updateProfile } = useAuth();
  const router = useRouter();
  const [investorData, setInvestorData] = useState<InvestorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<InvestorData>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);

  // Fetch investor profile
  useEffect(() => {
    const fetchInvestorProfile = async () => {
      if (!user?.investor_id || !token) {
        router.push('/investor/dashboard');
        return;
      }

      try {
        const response = await fetch(`API_BASE_URL/investors/${user.investor_id}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setInvestorData(data);
          setFormData(data);
        } else {
          setError('Impossible de charger le profil investisseur');
          setTimeout(() => router.push('/investor/dashboard'), 2000);
        }
      } catch (err) {
        console.error("Error fetching investor profile:", err);
        setError('Erreur lors du chargement du profil');
      } finally {
        setLoading(false);
      }
    };

    fetchInvestorProfile();
  }, [user?.investor_id, token, router]);

  const convertFileToBase64 = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  }, []);

  const handleImageUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Veuillez sélectionner un fichier image valide.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB.');
      return;
    }

    try {
      setUploadingImage(true);
      setError(null);

      const base64String = await convertFileToBase64(file);
      setFormData(prev => ({ ...prev, logo: base64String }));

      // If in view mode, save immediately
      if (!isEditing && investorData) {
        const updateData = { ...investorData, logo: base64String };
        const response = await fetch(`API_BASE_URL/investors/${investorData.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(updateData)
        });

        if (response.ok) {
          const updatedData = await response.json();
          setInvestorData(updatedData);
          setFormData(updatedData);

          // Also update user profile image
          await updateProfile({ profile_image: base64String });

          setSuccess('Photo de profil mise à jour avec succès !');
          setTimeout(() => setSuccess(null), 3000);
        } else {
          setError('Erreur lors de la mise à jour de la photo');
        }
      }
    } catch (err) {
      console.error('Error uploading image:', err);
      setError('Failed to process image. Please try again.');
    } finally {
      setUploadingImage(false);
    }
  }, [convertFileToBase64, isEditing, investorData, token, updateProfile]);

  const handleInputChange = (field: keyof InvestorData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handleSave = async () => {
    if (!investorData || !formData.name || !formData.email) {
      setError('Name and email are required.');
      return;
    }

    try {
      setSaveLoading(true);
      setError(null);

      const updateData = {
        ...investorData,
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone?.trim() || null,
        address: formData.address?.trim() || null,
        description: formData.description?.trim() || null,
        investment_focus: formData.investment_focus?.trim() || null,
      };

      const response = await fetch(`API_BASE_URL/investors/${investorData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(updateData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Erreur lors de la mise à jour');
      }

      const updatedData = await response.json();
      setInvestorData(updatedData);
      setFormData(updatedData);
      setIsEditing(false);

      // Update user profile if name or email changed
      if (formData.name !== investorData.name || formData.email !== investorData.email) {
        await updateProfile({
          name: formData.name,
          email: formData.email,
        });
      }

      setSuccess('Profil mis à jour avec succès !');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour du profil');
    } finally {
      setSaveLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData(investorData || {});
    setIsEditing(false);
    setError(null);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-4">
                <Skeleton className="h-20 w-20 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!investorData) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Profil investisseur non trouvé
            </h2>
            <p className="text-gray-600 mb-6">
              Impossible de charger votre profil investisseur.
            </p>
            <Button onClick={() => router.push('/investor/dashboard')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour au dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                My Investor Profile
              </h1>
              <p className="text-gray-600">
                Manage your investor profile information
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push('/investor/dashboard')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Dashboard
            </Button>
          </div>
        </div>

        {/* Alerts */}
        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-6 border-green-200 bg-green-50">
            <AlertCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              {success}
            </AlertDescription>
          </Alert>
        )}

        {/* Profile Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Profile Information</CardTitle>
              <Button
                variant={isEditing ? "outline" : "outline"}
                onClick={() => isEditing ? handleCancel() : setIsEditing(true)}
                disabled={saveLoading}
              >
                {isEditing ? (
                  <>
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </>
                ) : (
                  <>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Profile Picture */}
            <div className="flex items-center space-x-6">
              <div className="relative">
                <div className="h-20 w-20 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
                  {(formData.logo || investorData.logo) ? (
                    <Image
                      src={(formData.logo || investorData.logo)!}
                      alt={investorData.name}
                      width={80}
                      height={80}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Building2 className="h-8 w-8 text-gray-400" />
                  )}
                </div>
                <label
                  htmlFor="profile-image-upload"
                  className="absolute -bottom-1 -right-1 w-8 h-8 bg-white border-2 border-gray-200 rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors shadow-sm"
                >
                  {uploadingImage ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#CB90F1] border-t-transparent" />
                  ) : (
                    <Camera className="h-4 w-4 text-gray-600" />
                  )}
                </label>
                <input
                  id="profile-image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploadingImage}
                />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Profile Picture
                </h3>
                <p className="text-sm text-gray-600">
                  Click the camera icon to change your photo
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Max 5MB • JPG, PNG, WebP
                </p>
              </div>
            </div>

            {/* Form Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Name / Company *
                </label>
                {isEditing ? (
                  <Input
                    value={formData.name || ''}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Full name or company name"
                    className="h-11"
                    required
                  />
                ) : (
                  <p className="h-11 flex items-center px-3 bg-gray-50 rounded-md text-gray-900">
                    {investorData.name}
                  </p>
                )}
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Email *
                </label>
                {isEditing ? (
                  <Input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="votre.email@exemple.com"
                    className="h-11"
                    required
                  />
                ) : (
                  <p className="h-11 flex items-center px-3 bg-gray-50 rounded-md text-gray-900">
                    <Mail className="h-4 w-4 mr-2 text-gray-500" />
                    {investorData.email}
                  </p>
                )}
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Phone
                </label>
                {isEditing ? (
                  <Input
                    type="tel"
                    value={formData.phone || ''}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    placeholder="+1 (555) 123-4567"
                    className="h-11"
                  />
                ) : (
                  <p className="h-11 flex items-center px-3 bg-gray-50 rounded-md text-gray-900">
                    <Phone className="h-4 w-4 mr-2 text-gray-500" />
                    {investorData.phone || 'Not provided'}
                  </p>
                )}
              </div>

              {/* Legal Status */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Legal Status
                </label>
                {isEditing ? (
                  <select
                    value={formData.legal_status || ''}
                    onChange={(e) => handleInputChange('legal_status', e.target.value)}
                    className="h-11 w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#CB90F1] focus:border-transparent"
                  >
                    <option value="">Select</option>
                    <option value="Individual">Individual</option>
                    <option value="Company">Company</option>
                    <option value="Fund">Investment Fund</option>
                    <option value="Family Office">Family Office</option>
                  </select>
                ) : (
                  <p className="h-11 flex items-center px-3 bg-gray-50 rounded-md text-gray-900">
                    {investorData.legal_status || 'Not provided'}
                  </p>
                )}
              </div>

              {/* Investor Type */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Investor Type
                </label>
                {isEditing ? (
                  <select
                    value={formData.investor_type || ''}
                    onChange={(e) => handleInputChange('investor_type', e.target.value)}
                    className="h-11 w-full px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#CB90F1] focus:border-transparent"
                  >
                    <option value="">Select</option>
                    <option value="Angel Investor">Angel Investor</option>
                    <option value="Venture Capital">Venture Capital</option>
                    <option value="Private Equity">Private Equity</option>
                    <option value="Corporate Investor">Corporate Investor</option>
                    <option value="Other">Other</option>
                  </select>
                ) : (
                  <div className="h-11 flex items-center px-3 bg-gray-50 rounded-md">
                    <Badge variant="secondary">
                      {investorData.investor_type || 'Not provided'}
                    </Badge>
                  </div>
                )}
              </div>

              {/* Address */}
              <div className="space-y-2 md:col-span-1">
                <label className="text-sm font-medium text-gray-700">
                  Address
                </label>
                {isEditing ? (
                  <Input
                    value={formData.address || ''}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    placeholder="Complete address"
                    className="h-11"
                  />
                ) : (
                  <p className="h-11 flex items-center px-3 bg-gray-50 rounded-md text-gray-900">
                    <MapPin className="h-4 w-4 mr-2 text-gray-500" />
                    {investorData.address || 'Not provided'}
                  </p>
                )}
              </div>
            </div>

            {/* Investment Focus */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Investment Focus
              </label>
              {isEditing ? (
                <Textarea
                  value={formData.investment_focus || ''}
                  onChange={(e) => handleInputChange('investment_focus', e.target.value)}
                  placeholder="Describe your investment focus (sectors, stages, geography, etc.)"
                  rows={3}
                  className="resize-none"
                />
              ) : (
                <div className="min-h-[80px] p-3 bg-gray-50 rounded-md text-gray-900">
                  {investorData.investment_focus || 'Not provided'}
                </div>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Description
              </label>
              {isEditing ? (
                <Textarea
                  value={formData.description || ''}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Tell us about your investment experience and expertise..."
                  rows={4}
                  className="resize-none"
                />
              ) : (
                <div className="min-h-[100px] p-3 bg-gray-50 rounded-md text-gray-900">
                  {investorData.description || 'Not provided'}
                </div>
              )}
            </div>

            {/* Save Button */}
            {isEditing && (
              <div className="flex justify-end pt-4 border-t">
                <Button
                  onClick={handleSave}
                  disabled={saveLoading || !formData.name || !formData.email}
                  className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/80 hover:to-[#CB90F1]/80 text-white"
                >
                  {saveLoading ? (
                    <>
                      <div className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Profile Info */}
        <Card className="mt-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between text-sm text-gray-500">
              <div>
                Profile created: {new Date(investorData.created_at).toLocaleDateString('en-US')}
              </div>
              <div>
                Last updated: {new Date(investorData.updated_at).toLocaleDateString('en-US')}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
