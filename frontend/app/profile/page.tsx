"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Mail, Shield, ArrowLeft, Save, Edit, Camera } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

export default function ProfilePage() {
  const { user, isAuthenticated, updateProfile, updateProfileImage } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        email: user.email || "",
        role: user.role || "",
      });
    }
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleRoleChange = (value: string) => {
    setFormData(prev => ({
      ...prev,
      role: value
    }));
  };

  const handleSave = async () => {
    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const success = await updateProfile({
        name: formData.name,
        email: formData.email,
        role: formData.role,
      });

      if (success) {
        setSuccess("Profil mis à jour avec succès");
        setIsEditing(false);
      } else {
        setError("Error updating profile");
      }
    } catch {
      setError("Error updating profile");
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Vérifier la taille (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError("L'image ne doit pas dépasser 5MB");
      return;
    }

    // Vérifier le type
    if (!file.type.startsWith('image/')) {
      setError("Le fichier doit être une image");
      return;
    }

    setIsUploadingImage(true);
    setError("");
    setSuccess("");

    try {
      const success = await updateProfileImage(file);
      if (success) {
        setSuccess("Photo de profil mise à jour avec succès");
      } else {
        setError("Error updating profile image");
      }
    } catch {
      setError("Error updating profile image");
    } finally {
      setIsUploadingImage(false);
    }
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gradient-to-br from-[#F18585] via-[#CB90F1] to-[#D5A8F2] py-12 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
                          <Link href="/" className="inline-flex items-center text-white/80 hover:text-white mb-6 transition-colors">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Link>
              <h1 className="text-3xl font-bold text-white">My Profile</h1>
              <p className="text-white/80 mt-2">Manage your personal information</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Profil Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-1"
            >
              <Card className="backdrop-blur-lg bg-white/95 border-white/20 shadow-2xl">
                <CardContent className="pt-8 pb-8 text-center">
                  <div className="relative group">
                    <Avatar className="w-24 h-24 mx-auto mb-4">
                      <AvatarImage src={user.profile_image} alt={user.name} />
                      <AvatarFallback className="text-2xl">
                        {user.name?.charAt(0)?.toUpperCase() || <User className="w-8 h-8" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/50 rounded-full">
                      <label htmlFor="profile-image-upload" className="cursor-pointer">
                        <Camera className="w-6 h-6 text-white" />
                      </label>
                      <input
                        id="profile-image-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        disabled={isUploadingImage}
                      />
                    </div>
                    {isUploadingImage && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                      </div>
                    )}
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 mb-2">{user.name}</h2>
                  <p className="text-gray-600 mb-4">{user.email}</p>
                  <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-[#C174F2]/10 text-[#C174F2]">
                    <Shield className="w-4 h-4 mr-1" />
                    {user.role}
                  </div>
                  <div className="mt-4 text-sm text-gray-500">
                    <p>Member since {new Date(user.created_at).toLocaleDateString('en-US')}</p>
                    {user.last_login && (
                      <p>Last login: {new Date(user.last_login).toLocaleDateString('en-US')}</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Informations */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="lg:col-span-2"
            >
              <Card className="backdrop-blur-lg bg-white/95 border-white/20 shadow-2xl">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-xl font-bold text-gray-900">
                        Personal Information
                      </CardTitle>
                      <CardDescription>
                        Edit your profile information
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="default"
                      onClick={() => setIsEditing(!isEditing)}
                      className="flex items-center"
                    >
                      {isEditing ? (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save
                        </>
                      ) : (
                        <>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </>
                      )}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent>
                  {error && (
                    <Alert className="border-red-200 bg-red-50 mb-4">
                      <AlertDescription className="text-red-800">
                        {error}
                      </AlertDescription>
                    </Alert>
                  )}

                  {success && (
                    <Alert className="border-green-200 bg-green-50 mb-4">
                      <AlertDescription className="text-green-800">
                        {success}
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-gray-700 font-medium">
                        Full Name
                      </Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <Input
                          id="name"
                          name="name"
                          type="text"
                          value={formData.name}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                          className="pl-10 h-12 border-gray-200 focus:border-[#C174F2] focus:ring-[#C174F2]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-gray-700 font-medium">
                        Email
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                          className="pl-10 h-12 border-gray-200 focus:border-[#C174F2] focus:ring-[#C174F2]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="role" className="text-gray-700 font-medium">
                        Account Type
                      </Label>
                      <Select 
                        value={formData.role} 
                        onValueChange={handleRoleChange}
                        disabled={!isEditing}
                      >
                        <SelectTrigger className="h-12 border-gray-200 focus:border-[#C174F2] focus:ring-[#C174F2]">
                          <SelectValue placeholder="Select your account type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="visitor">Visitor</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {isEditing && (
                      <div className="flex space-x-4 pt-4">
                        <Button
                          onClick={handleSave}
                          disabled={isLoading}
                          className="bg-[#C174F2] hover:bg-[#A85FDB] text-white"
                        >
                          {isLoading ? "Saving..." : "Save Changes"}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setIsEditing(false);
                            setFormData({
                              name: user.name || "",
                              email: user.email || "",
                              role: user.role || "",
                            });
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
