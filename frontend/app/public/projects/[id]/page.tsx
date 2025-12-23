"use client"

import { useState, useEffect, useCallback } from "react"
import { API_BASE_URL } from "@/lib/config"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  ArrowLeft,
  Calendar,
  Mail,
  Globe,
  Building,
  MapPin,
  ExternalLink,
  Phone,
  Linkedin,
  TrendingUp,
  MessageSquare,
  User,
  Users,
  X,
} from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/AuthContext"
import { formatUrl } from "@/lib/utils"

// Project interface based on actual database schema
interface Founder {
  id: number
  name: string
  role?: string
  email?: string
  phone?: string
  bio?: string
  linkedin_url?: string
  profile_image?: string
}

interface ProjectDetail {
  id: number
  name: string
  legal_status?: string
  address?: string
  email: string
  phone?: string
  description?: string
  website_url?: string
  social_media_url?: string
  project_status?: string
  needs?: string
  sector?: string
  maturity?: string
  is_featured: boolean
  logo?: string
  created_at: string
  updated_at: string
  // Founders data from separate table
  founders?: Founder[]
}

export default function ProjectDetailPage() {

  const params = useParams()
  const router = useRouter()
  const { token, isAuthenticated, refreshUser } = useAuth()

  const projectId = params?.id as string

  const [project, setProject] = useState<ProjectDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // État pour le modal d'investissement
  const [isInvestDialogOpen, setIsInvestDialogOpen] = useState(false)
  const [investmentLoading, setInvestmentLoading] = useState(false)
  const [investmentError, setInvestmentError] = useState<string | null>(null)
  const [investmentSuccess, setInvestmentSuccess] = useState(false)

  // Formulaire d'investissement minimal
  const [investorType, setInvestorType] = useState("")
  const [investmentFocus, setInvestmentFocus] = useState("")

  // État pour le modal de détails du founder
  const [selectedFounder, setSelectedFounder] = useState<Founder | null>(null)
  const [isFounderDialogOpen, setIsFounderDialogOpen] = useState(false)

  // API base URL

  // Fetch project details from API
  const fetchProject = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`${API_BASE_URL}/startups/${projectId}`)
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Project not found')
        }
        throw new Error('Failed to fetch project details')
      }

      const data = await response.json()
      setProject(data)
    } catch (error) {
      console.error('Error fetching project:', error)
      setError(error instanceof Error ? error.message : 'An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }, [projectId])

  // Load project on component mount
  useEffect(() => {
    if (projectId) {
      fetchProject()
    }
  }, [projectId, fetchProject])

  // Investment function
  const handleInvestment = async () => {
    if (!isAuthenticated || !token) {
      setInvestmentError("You must be logged in to invest")
      return
    }

    // Validation des champs obligatoires
    if (!investorType.trim()) {
      setInvestmentError("Investor Type is required")
      return
    }

    if (!investmentFocus.trim()) {
      setInvestmentError("Investment Focus is required")
      return
    }

    setInvestmentLoading(true)
    setInvestmentError(null)

    try {
      const response = await fetch(`${API_BASE_URL}/startups/${projectId}/invest`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          investor_type: investorType.trim(),
          investment_focus: investmentFocus.trim(),
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Error during investment')
      }

      await response.json()

      // Rafraîchir les données utilisateur pour mettre à jour le rôle
      await refreshUser()

      setInvestmentSuccess(true)

      // Fermer le dialog après 3 secondes pour laisser le temps de voir le message
      setTimeout(() => {
        setIsInvestDialogOpen(false)
        setInvestmentSuccess(false)
        setInvestorType("")
        setInvestmentFocus("")
      }, 3000)

    } catch (error) {
      console.error('Investment error:', error)
      setInvestmentError(error instanceof Error ? error.message : 'An unexpected error occurred')
    } finally {
      setInvestmentLoading(false)
    }
  }

  // Function to reset the modal
  const resetInvestmentModal = () => {
    setInvestmentError(null)
    setInvestmentSuccess(false)
    setInvestorType("")
    setInvestmentFocus("")
  }

  // Function to open founder modal
  const openFounderModal = (founder: Founder) => {
    setSelectedFounder(founder)
    setIsFounderDialogOpen(true)
  }

  // Function to close founder modal
  const closeFounderModal = () => {
    setSelectedFounder(null)
    setIsFounderDialogOpen(false)
  }

  // Function to get status badge style (using catalog palette)
  const getStatusBadgeStyle = (status: string) => {
    if (!status) return { backgroundColor: 'rgb(229, 231, 235)', color: 'rgb(75, 85, 99)' }

    switch (status.toLowerCase()) {
      case "completed":
      case "launched":
        return { backgroundColor: '#CB90F1', color: 'white' }
      case "in progress":
      case "development":
        return { backgroundColor: '#F18585', color: 'white' }
      case "planning":
      case "idea":
        return { backgroundColor: 'rgb(59, 130, 246)', color: 'white' }
      case "on hold":
      case "paused":
        return { backgroundColor: 'rgb(156, 163, 175)', color: 'white' }
      default:
        return { backgroundColor: 'rgb(229, 231, 235)', color: 'rgb(75, 85, 99)' }
    }
  }

  // Function to get maturity badge style (using catalog palette)
  const getMaturityBadgeStyle = (maturity: string) => {
    if (!maturity) return { backgroundColor: 'rgb(229, 231, 235)', color: 'rgb(75, 85, 99)' }

    switch (maturity.toLowerCase()) {
      case "seed":
        return { backgroundColor: 'rgb(245, 158, 11)', color: 'white' }
      case "early stage":
        return { backgroundColor: '#F18585', color: 'white' }
      case "growth":
        return { backgroundColor: '#CB90F1', color: 'white' }
      case "mature":
        return { backgroundColor: 'rgb(16, 185, 129)', color: 'white' }
      default:
        return { backgroundColor: 'rgb(229, 231, 235)', color: 'rgb(75, 85, 99)' }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
        <div className="container mx-auto px-4 py-8 space-y-6">
          {/* Back button skeleton */}
          <Skeleton className="h-10 w-32" />

          {/* Header skeleton */}
          <div className="space-y-4">
            <Skeleton className="h-10 sm:h-12 w-3/4" />
            <div className="flex space-x-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-24" />
            </div>
            <Skeleton className="h-20 w-full" />
          </div>

          {/* Content skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-48 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
        <div className="container mx-auto px-4 py-8">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="mb-6 flex items-center space-x-2 border-gray-200 hover:border-[#CB90F1] hover:text-[#CB90F1] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Button>

          <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50 text-center py-12">
            <CardContent>
              <h2 className="text-2xl font-bold mb-4 text-red-600">
                {error === 'Project not found' ? 'Project Not Found' : 'Error Loading Project'}
              </h2>
              <p className="text-gray-600 mb-6">
                {error === 'Project not found'
                  ? 'The project you are looking for does not exist or has been removed.'
                  : 'There was an error loading the project details. Please try again.'}
              </p>
              <div className="space-x-4">
                <Button
                  onClick={() => router.back()}
                  variant="outline"
                  className="border-gray-200 hover:border-[#CB90F1] hover:text-[#CB90F1] transition-colors"
                >
                  Go Back
                </Button>
                {error !== 'Project not found' && (
                  <Button
                    onClick={fetchProject}
                    className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white transition-all"
                  >
                    Try Again
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="container mx-auto px-4 py-8 space-y-6">
        {/* Header with back button */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => router.back()}
              className="flex items-center space-x-2 border-gray-200 hover:border-[#CB90F1] hover:text-[#CB90F1] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-[#F18585] to-[#CB90F1] bg-clip-text text-transparent">
                {project.name}
              </h1>
              {project.is_featured && (
                <Badge className="mt-2 bg-gradient-to-r from-[#F18585] to-[#CB90F1] text-white">
                  Featured Project
                </Badge>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            {project.website_url && (
              <Button
                onClick={async () => {
                // Incrémenter le compteur de clics sur le site web
                try {
                  await fetch(`${API_BASE_URL}/startups/${projectId}/increment-website-click`, {
                    method: 'POST',
                  });
                } catch (error) {
                  console.error('Error incrementing website click count:', error);
                }
                // Ouvrir le site web dans un nouvel onglet
                const formattedUrl = formatUrl(project.website_url);
                console.log('Original URL:', project.website_url);
                console.log('Formatted URL:', formattedUrl);
                window.open(formattedUrl, '_blank');
              }}
                className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white transition-all whitespace-nowrap"
              >
                <Globe className="mr-2 h-4 w-4" />
                Visit Website
                <ExternalLink className="ml-2 h-4 w-4" />
              </Button>
            )}

            {isAuthenticated && (
              <Dialog open={isInvestDialogOpen} onOpenChange={(open) => {
                setIsInvestDialogOpen(open)
                if (!open) resetInvestmentModal()
              }}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-[#CB90F1] text-[#CB90F1] hover:bg-[#CB90F1] hover:text-white transition-all whitespace-nowrap"
                  >
                    <TrendingUp className="mr-2 h-4 w-4" />
                    Invest
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Become an Investor</DialogTitle>
                    <DialogDescription>
                      Join this project as an investor and start collaborating with the team.
                      <br />
                      <span className="text-sm text-gray-500 mt-2 block">* Required fields</span>
                    </DialogDescription>
                  </DialogHeader>

                  {investmentSuccess ? (
                    <Alert className="border-green-200 bg-green-50">
                      <MessageSquare className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        <div className="space-y-2">
                          <p className="font-semibold">🎉 Investment successful!</p>
                          <ul className="text-sm space-y-1">
                            <li>✓ Your role has been updated to &quot;Investor&quot;</li>
                            <li>✓ A conversation has been created with the founders</li>
                            <li>✓ Your investment details have been sent as the first message</li>
                            <li>✓ You can now access the investor dashboard</li>
                          </ul>
                        </div>
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <div className="space-y-4">
                      {investmentError && (
                        <Alert className="border-red-200 bg-red-50">
                          <AlertDescription className="text-red-800">
                            {investmentError}
                          </AlertDescription>
                        </Alert>
                      )}

                      <div className="space-y-2">
                        <Label htmlFor="investor-type">Investor Type <span className="text-red-500">*</span></Label>
                        <Input
                          id="investor-type"
                          placeholder="e.g., Business Angel, VC, Family Office..."
                          value={investorType}
                          onChange={(e) => setInvestorType(e.target.value)}
                          required
                          className={!investorType.trim() && investmentError?.includes("Investor Type") ? "border-red-500" : ""}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="investment-focus">Investment Focus <span className="text-red-500">*</span></Label>
                        <Textarea
                          id="investment-focus"
                          placeholder="e.g., Fintech, SaaS, E-commerce..."
                          value={investmentFocus}
                          onChange={(e) => setInvestmentFocus(e.target.value)}
                          rows={3}
                          required
                          className={!investmentFocus.trim() && investmentError?.includes("Investment Focus") ? "border-red-500" : ""}
                        />
                      </div>

                      <div className="flex justify-end space-x-2 pt-4">
                        <Button
                          variant="outline"
                          onClick={() => setIsInvestDialogOpen(false)}
                          disabled={investmentLoading}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleInvestment}
                          disabled={investmentLoading}
                          className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white"
                        >
                          {investmentLoading ? "Processing..." : "Confirm Investment"}
                        </Button>
                      </div>
                    </div>
                  )}
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {project.project_status && (
            <Badge style={getStatusBadgeStyle(project.project_status)}>
              {project.project_status}
            </Badge>
          )}
          {project.maturity && (
            <Badge style={getMaturityBadgeStyle(project.maturity)}>
              {project.maturity}
            </Badge>
          )}
          {project.sector && (
            <Badge variant="outline" className="border-[#CB90F1] text-[#CB90F1]">
              <Building className="mr-1 h-3 w-3" />
              {project.sector}
            </Badge>
          )}
        </div>

        <p className="text-lg text-gray-700 leading-relaxed">
          {project.description}
        </p>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="text-gray-900">Project Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-[#CB90F1]" />
                    <span className="text-sm text-gray-600">Created:</span>
                    <span>{new Date(project.created_at).toLocaleDateString()}</span>
                  </div>

                  {project.address && (
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-[#F18585]" />
                      <span className="text-sm text-gray-600">Address:</span>
                      <span>{project.address}</span>
                    </div>
                  )}

                  {project.legal_status && (
                    <div className="flex items-center space-x-2">
                      <Building className="h-4 w-4 text-[#CB90F1]" />
                      <span className="text-sm text-gray-600">Legal Status:</span>
                      <span>{project.legal_status}</span>
                    </div>
                  )}

                  {project.phone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-[#F18585]" />
                      <span className="text-sm text-gray-600">Phone:</span>
                      <span>{project.phone}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Founders */}
            {project.founders && project.founders.length > 0 && (
              <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-gray-900">
                    <Users className="h-5 w-5 text-[#CB90F1]" />
                    Founders & Team
                    <Badge variant="outline" className="ml-2 text-xs">
                      {project.founders.length} member{project.founders.length > 1 ? 's' : ''}
                    </Badge>
                  </CardTitle>
                  <CardDescription>Meet the team behind this project</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {project.founders.map((founder) => (
                      <div key={founder.id} className="group relative">
                        <Button
                          variant="ghost"
                          onClick={() => openFounderModal(founder)}
                          className="w-full h-auto p-0 hover:bg-gradient-to-r hover:from-[#F18585]/5 hover:to-[#CB90F1]/5 transition-all duration-300"
                        >
                          <div className="flex items-center space-x-4 p-4 rounded-xl border border-gray-200/50 bg-white/50 group-hover:border-[#CB90F1]/30 group-hover:shadow-lg transition-all duration-300 w-full">
                            <div className="relative">
                              <Avatar className="h-14 w-14 ring-2 ring-gray-100 group-hover:ring-[#CB90F1]/20 transition-all">
                                <AvatarImage src={founder.profile_image} alt={founder.name} />
                                <AvatarFallback className="bg-gradient-to-br from-[#F18585] to-[#CB90F1] text-white font-semibold text-lg">
                                  {founder.name.substring(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <User className="h-3 w-3 text-white" />
                              </div>
                            </div>
                            <div className="flex-1 text-left min-w-0">
                              <h4 className="font-semibold text-gray-900 text-base group-hover:text-[#CB90F1] transition-colors truncate">
                                {founder.name}
                              </h4>
                              <p className="text-sm text-gray-600 font-medium mt-1">{founder.role || "Team Member"}</p>
                              {founder.bio && (
                                <p className="text-xs text-gray-500 mt-2 line-clamp-2">{founder.bio}</p>
                              )}
                              <div className="flex items-center gap-1 mt-3">
                                {founder.email && (
                                  <div className="w-2 h-2 bg-[#CB90F1] rounded-full" />
                                )}
                                {founder.linkedin_url && (
                                  <div className="w-2 h-2 bg-[#F18585] rounded-full" />
                                )}
                                {founder.phone && (
                                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                                )}
                                <span className="text-xs text-gray-400 ml-2">Click for details</span>
                              </div>
                            </div>
                          </div>
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Founder Details Modal */}
            <Dialog open={isFounderDialogOpen} onOpenChange={setIsFounderDialogOpen}>
              <DialogContent className="sm:max-w-[500px] max-h-[80vh] overflow-y-auto">
                <DialogHeader className="relative">
                  <Button
                    variant="ghost"
                    size="default"
                    onClick={closeFounderModal}
                    className="absolute -top-2 -right-2 h-8 w-8 rounded-full hover:bg-gray-100"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center gap-4 pr-8">
                    <Avatar className="h-16 w-16 ring-2 ring-[#CB90F1]/20">
                      <AvatarImage src={selectedFounder?.profile_image} alt={selectedFounder?.name} />
                      <AvatarFallback className="bg-gradient-to-br from-[#F18585] to-[#CB90F1] text-white font-semibold text-xl">
                        {selectedFounder?.name.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <DialogTitle className="text-xl font-bold text-gray-900 mb-1">
                        {selectedFounder?.name}
                      </DialogTitle>
                      <Badge
                        variant="outline"
                        className="bg-gradient-to-r from-[#F18585]/10 to-[#CB90F1]/10 border-[#CB90F1]/20 text-[#CB90F1]"
                      >
                        {selectedFounder?.role || "Team Member"}
                      </Badge>
                    </div>
                  </div>
                </DialogHeader>

                <div className="space-y-6 mt-6">
                  {/* Bio Section */}
                  {selectedFounder?.bio && (
                    <div className="space-y-2">
                      <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                        <User className="h-4 w-4 text-[#CB90F1]" />
                        About
                      </h4>
                      <p className="text-gray-700 text-sm leading-relaxed bg-gray-50 p-3 rounded-lg">
                        {selectedFounder.bio}
                      </p>
                    </div>
                  )}

                  {/* Contact Information */}
                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                      <Mail className="h-4 w-4 text-[#CB90F1]" />
                      Contact Information
                    </h4>

                    <div className="space-y-3">
                      {selectedFounder?.email && (
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <Mail className="h-4 w-4 text-[#CB90F1]" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">Email</p>
                              <p className="text-xs text-gray-600">{selectedFounder.email}</p>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="default"
                            onClick={() => window.location.href = `mailto:${selectedFounder.email}`}
                            className="border-[#CB90F1]/20 text-[#CB90F1] hover:bg-[#CB90F1] hover:text-white transition-all"
                          >
                            <Mail className="h-3 w-3 mr-1" />
                            Send Email
                          </Button>
                        </div>
                      )}

                      {selectedFounder?.phone && (
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <Phone className="h-4 w-4 text-[#F18585]" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">Phone</p>
                              <p className="text-xs text-gray-600">{selectedFounder.phone}</p>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="default"
                            onClick={() => window.location.href = `tel:${selectedFounder.phone}`}
                            className="border-[#F18585]/20 text-[#F18585] hover:bg-[#F18585] hover:text-white transition-all"
                          >
                            <Phone className="h-3 w-3 mr-1" />
                            Call
                          </Button>
                        </div>
                      )}

                      {selectedFounder?.linkedin_url && (
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center gap-3">
                            <Linkedin className="h-4 w-4 text-blue-600" />
                            <div>
                              <p className="text-sm font-medium text-gray-900">LinkedIn</p>
                              <p className="text-xs text-gray-600">Professional profile</p>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="default"
                            onClick={() => window.open(selectedFounder.linkedin_url, '_blank')}
                            className="border-blue-600/20 text-blue-600 hover:bg-blue-600 hover:text-white transition-all"
                          >
                            <Linkedin className="h-3 w-3 mr-1" />
                            View Profile
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex gap-2">
                      {selectedFounder?.email && (
                        <Button
                          onClick={() => window.location.href = `mailto:${selectedFounder.email}`}
                          className="flex-1 bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white transition-all"
                        >
                          <Mail className="h-4 w-4 mr-2" />
                          Contact {selectedFounder.name.split(' ')[0]}
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        onClick={closeFounderModal}
                        className="border-gray-200 hover:border-gray-300"
                      >
                        Close
                      </Button>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Project Needs */}
            {project.needs && (
              <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50">
                <CardHeader>
                  <CardTitle className="text-gray-900">Project Needs</CardTitle>
                  <CardDescription className="text-gray-600">Current requirements and looking for</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 whitespace-pre-line">{project.needs}</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Contact Information */}
            <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="text-gray-900">Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-[#CB90F1]" />
                  <a
                    href={`mailto:${project.email}`}
                    className="text-sm hover:underline text-[#CB90F1] transition-colors"
                  >
                    {project.email}
                  </a>
                </div>

                {project.phone && (
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-[#F18585]" />
                    <a
                      href={`tel:${project.phone}`}
                      className="text-sm hover:underline text-[#F18585] transition-colors"
                    >
                      {project.phone}
                    </a>
                  </div>
                )}

                {project.website_url && (
                  <div className="flex items-center space-x-2">
                    <Globe className="h-4 w-4 text-[#CB90F1]" />
                    <a
                      href={formatUrl(project.website_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={async (e) => {
                        e.preventDefault();
                        // Incrémenter le compteur de clics sur le site web
                        try {
                          await fetch(`${API_BASE_URL}/startups/${projectId}/increment-website-click`, {
                            method: 'POST',
                          });
                        } catch (error) {
                          console.error('Error incrementing website click count:', error);
                        }
                        // Ouvrir le site web dans un nouvel onglet
                        window.open(project.website_url, '_blank');
                      }}
                      className="text-sm hover:underline text-[#CB90F1] transition-colors"
                    >
                      Visit Website
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Social Media */}
            {project.social_media_url && (
              <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50">
                <CardHeader>
                  <CardTitle className="text-gray-900">Social Media</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-2">
                    <ExternalLink className="h-4 w-4 text-[#F18585]" />
                    <a
                      href={formatUrl(project.social_media_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={async (e) => {
                        e.preventDefault();
                        // Incrémenter le compteur de clics sur les réseaux sociaux
                        try {
                          await fetch(`${API_BASE_URL}/startups/${projectId}/increment-social-click`, {
                            method: 'POST',
                          });
                        } catch (error) {
                          console.error('Error incrementing social media click count:', error);
                        }
                        // Ouvrir le lien des réseaux sociaux dans un nouvel onglet
                        window.open(project.social_media_url, '_blank');
                      }}
                      className="text-sm hover:underline text-[#F18585] transition-colors"
                    >
                      Visit Social Media
                    </a>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Project Stats */}
            <Card className="bg-white/80 backdrop-blur-sm border-gray-200/50">
              <CardHeader>
                <CardTitle className="text-gray-900">Project Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Created:</span>
                  <span className="text-sm">
                    {new Date(project.created_at).toLocaleDateString()}
                  </span>
                </div>
                {project.project_status && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Status:</span>
                    <Badge style={getStatusBadgeStyle(project.project_status)} className="text-xs">
                      {project.project_status}
                    </Badge>
                  </div>
                )}
                {project.maturity && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Maturity:</span>
                    <Badge style={getMaturityBadgeStyle(project.maturity)} className="text-xs">
                      {project.maturity}
                    </Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
