"use client";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarDays, MapPin, Building, Euro, Eye, ExternalLink, Plus, Search, Send, CheckCircle, Settings, User } from "lucide-react";
import Link from "next/link";
import { OpportunityApplicationModal } from "@/components/ui/opportunity-application-modal";
import { formatUrl } from "@/lib/utils";

interface Opportunity {
  id: number;
  title: string;
  description: string;
  opportunity_type: string;
  category: string;
  amount: string;
  deadline: string;
  organization: string;
  location: string;
  is_active: boolean;
  is_featured: boolean;
  view_count: number;
  application_count: number;
  created_at: string;
  created_by?: number;
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  requirements?: string;
  website_url?: string;
  application_url?: string;
}

import { API_BASE_URL } from '@/lib/config';

export default function StartupOpportunitiesPage() {
  const { token, user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isApplicationModalOpen, setIsApplicationModalOpen] = useState(false);
  const [applicationOpportunity, setApplicationOpportunity] = useState<Opportunity | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [activeTab, setActiveTab] = useState<"all" | "mine">("all");
  const [appliedOpportunityIds, setAppliedOpportunityIds] = useState<Set<number>>(new Set());

  // Formulaire de création
  const [myStartups, setMyStartups] = useState<{id:number; name:string; website_url?:string}[]>([]);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    opportunity_type: "funding",
    organization: "",
    organization_id: "",
    amount: "",
    deadline: "",
    location: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    requirements: "",
    website_url: "",
    application_url: ""
  });

  // Charger les opportunités
  const fetchOpportunities = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}/opportunities`);
      if (!response.ok) {
        throw new Error('Error loading opportunities');
      }

      const data = await response.json();
      setOpportunities(data);
    } catch (error) {
      console.error('Error:', error);
      setError(error instanceof Error ? error.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Charger les IDs appliqués depuis le backend
  const fetchAppliedOpportunities = useCallback(async () => {
    if (!token) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/my-applied-opportunities`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAppliedOpportunityIds(new Set(data.applied_opportunity_ids));
      }
    } catch (error) {
      console.error('Error loading applications:', error);
    }
  }, [token]);

  useEffect(() => {
    fetchOpportunities();
    fetchAppliedOpportunities();
  }, [fetchAppliedOpportunities]);

  // Charger les startups de l'utilisateur (pour le dropdown)
  useEffect(() => {
    const loadStartups = async () => {
      if (!token) return;
      try {
        const resp = await fetch(`${API_BASE_URL}/my-startups`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (resp.ok) {
          const data = await resp.json();
          setMyStartups(data || []);
        }
      } catch {}
    };
    loadStartups();
  }, [token]);


  // Ouvrir le détail d'une opportunité
  const openOpportunityDetail = async (opportunityId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/opportunities/${opportunityId}`);
      if (!response.ok) {
        throw new Error('Error loading opportunity details');
      }

      const data = await response.json();
      setSelectedOpportunity(data);
      setIsDetailModalOpen(true);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  // Créer une nouvelle opportunité
  const createOpportunity = async () => {
    if (!token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/opportunities`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          organization: formData.organization_id ? formData.organization : formData.organization,
          deadline: formData.deadline ? new Date(formData.deadline).toISOString() : null
        })
      });

      if (!response.ok) {
        throw new Error('Error creating opportunity');
      }

      setIsCreateModalOpen(false);
      setFormData({
        title: "",
        description: "",
        opportunity_type: "funding",
        organization: "",
        organization_id: "",
        amount: "",
        deadline: "",
        location: "",
        contact_name: "",
        contact_email: "",
        contact_phone: "",
        requirements: "",
        website_url: "",
        application_url: ""
      });
      fetchOpportunities();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  // Filtrer les opportunités
  const filteredOpportunities = opportunities.filter(opp => {
    const matchesSearch = opp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         opp.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         opp.organization?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || opp.opportunity_type === filterType;
    const matchesOwner = activeTab === "all" || (activeTab === "mine" && opp.created_by === user?.id);
    return matchesSearch && matchesType && matchesOwner;
  });

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'funding': return 'bg-green-100 text-green-800';
      case 'job': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'funding': return 'Funding';
      case 'job': return 'Job';
      default: return type;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US');
  };

  const openApplicationModal = (opportunity: Opportunity) => {
    setApplicationOpportunity(opportunity);
    setIsApplicationModalOpen(true);
  };

  if (loading) {
    return (
      <ProtectedRoute requiredRole="founder">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="text-center">Loading opportunities...</div>
        </div>
      </ProtectedRoute>
    );
  }

  if (error) {
    return (
      <ProtectedRoute requiredRole="founder">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="text-center text-red-600">Error: {error}</div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute requiredRole="founder">
      <div className="p-4 sm:p-6 lg:p-8">
        {/* En-tête */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Opportunities
            </h1>
            <p className="text-gray-600 mt-2">
              Discover funding opportunities and partnerships for your startup.
            </p>
          </div>
          <Button onClick={() => setIsCreateModalOpen(true)} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Create Opportunity
          </Button>
        </div>

        {/* Filtres et recherche */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search opportunities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="funding">Funding</SelectItem>
            <SelectItem value="job">Job</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Onglets My / All pour les founders */}
        {user?.role === "founder" && (
          <div className="mb-6 flex gap-2">
            <Button variant={activeTab === 'all' ? undefined : 'outline'} onClick={() => setActiveTab('all')}>All Opportunities</Button>
            <Button variant={activeTab === 'mine' ? undefined : 'outline'} onClick={() => setActiveTab('mine')}>My Opportunities</Button>
          </div>
        )}

        {/* Liste des opportunités */}
        <div className="grid gap-6">
          {filteredOpportunities.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">No opportunities found.</p>
            </div>
          ) : (
            filteredOpportunities.map((opportunity) => (
              <Card key={opportunity.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={getTypeColor(opportunity.opportunity_type)}>
                          {getTypeLabel(opportunity.opportunity_type)}
                        </Badge>
                        {opportunity.is_featured && (
                          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                            Featured
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-xl mb-2">{opportunity.title}</CardTitle>
                      <p className="text-gray-600 line-clamp-2">{opportunity.description}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    {opportunity.organization && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Building className="h-4 w-4" />
                        {opportunity.organization}
                      </div>
                    )}
                    {opportunity.location && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="h-4 w-4" />
                        {opportunity.location}
                      </div>
                    )}
                    {opportunity.amount && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Euro className="h-4 w-4" />
                        {opportunity.amount}
                      </div>
                    )}
                    {opportunity.deadline && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <CalendarDays className="h-4 w-4" />
                        {formatDate(opportunity.deadline)}
                      </div>
                    )}
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <Eye className="h-4 w-4" />
                        {opportunity.view_count} views
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {opportunity.application_count} candidatures
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => openOpportunityDetail(opportunity.id)}
                      >
                        View details
                      </Button>
                      {/* Affichage du bouton selon contexte */}
                      {opportunity.created_by === user?.id ? (
                        <Link href={`/startup/manage-opportunities?id=${opportunity.id}`}>
                          <Button className="flex items-center">
                            <Settings className="h-4 w-4 mr-1" />
                            Manage opporunities
                          </Button>
                        </Link>
                      ) : appliedOpportunityIds.has(opportunity.id) ? (
                        <Button disabled className="flex items-center" variant="outline">
                          <CheckCircle className="h-4 w-4 mr-1 text-green-600" />
                          Already applied
                        </Button>
                      ) : (
                        <Button onClick={() => openApplicationModal(opportunity)}>
                          <Send className="h-4 w-4 mr-1" />
                          Apply
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Modal de détail */}
        <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            {selectedOpportunity && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className={getTypeColor(selectedOpportunity.opportunity_type)}>
                      {getTypeLabel(selectedOpportunity.opportunity_type)}
                    </Badge>
                    {selectedOpportunity.is_featured && (
                      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                        Featured
                      </Badge>
                    )}
                  </div>
                  <DialogTitle className="text-2xl">{selectedOpportunity.title}</DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                  {/* Informations principales */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedOpportunity.organization && (
                      <div>
                        <Label className="text-sm font-medium">Organization</Label>
                        <p className="text-sm text-gray-600">{selectedOpportunity.organization}</p>
                      </div>
                    )}
                    {selectedOpportunity.location && (
                      <div>
                        <Label className="text-sm font-medium">Location</Label>
                        <p className="text-sm text-gray-600">{selectedOpportunity.location}</p>
                      </div>
                    )}
                    {selectedOpportunity.amount && (
                      <div>
                        <Label className="text-sm font-medium">Amount</Label>
                        <p className="text-sm text-gray-600">{selectedOpportunity.amount}</p>
                      </div>
                    )}
                    {selectedOpportunity.deadline && (
                      <div>
                        <Label className="text-sm font-medium">Deadline</Label>
                        <p className="text-sm text-gray-600">{formatDate(selectedOpportunity.deadline)}</p>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div>
                    <Label className="text-sm font-medium">Description</Label>
                    <p className="text-sm text-gray-600 mt-1">{selectedOpportunity.description}</p>
                  </div>

                  {/* Requirements */}
                  {selectedOpportunity.requirements && (
                    <div>
                      <Label className="text-sm font-medium">Requirements</Label>
                      <p className="text-sm text-gray-600 mt-1">{selectedOpportunity.requirements}</p>
                    </div>
                  )}

                  {/* Contact */}
                  {(selectedOpportunity.contact_name || selectedOpportunity.contact_email || selectedOpportunity.contact_phone) && (
                    <div>
                      <Label className="text-sm font-medium">Contact</Label>
                      <div className="mt-1 space-y-1">
                        {selectedOpportunity.contact_name && (
                          <p className="text-sm text-gray-600">Name: {selectedOpportunity.contact_name}</p>
                        )}
                        {selectedOpportunity.contact_email && (
                          <p className="text-sm text-gray-600">Email: {selectedOpportunity.contact_email}</p>
                        )}
                        {selectedOpportunity.contact_phone && (
                          <p className="text-sm text-gray-600">Phone: {selectedOpportunity.contact_phone}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Liens et actions */}
                  {/* Actions supprimées: on affiche uniquement les détails sans bouton Apply */}
                  {selectedOpportunity.website_url && (
                    <div className="pt-2">
                      <a
                        href={formatUrl(selectedOpportunity.website_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-blue-600 hover:underline"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Website
                      </a>
                    </div>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal de création */}
        <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Opportunity</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Opportunity title"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Detailed description"
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="opportunity_type">Type *</Label>
                <Select value={formData.opportunity_type} onValueChange={(value) => setFormData({ ...formData, opportunity_type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="funding">Funding</SelectItem>
                    <SelectItem value="job">Job</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="organization">Organization</Label>
                <Select
                  value={formData.organization_id}
                  onValueChange={(value) => {
                    if (value === "custom") {
                      setFormData({ ...formData, organization_id: "custom" });
                      return;
                    }
                    const s = myStartups.find(st => String(st.id) === value);
                    setFormData({ ...formData, organization_id: value, organization: s?.name || "" });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={myStartups.length > 0 ? "Select one of my startups" : "No startup found - type below"} />
                  </SelectTrigger>
                  <SelectContent>
                    {myStartups.length === 0 ? (
                      <SelectItem value="none" disabled>No startup available</SelectItem>
                    ) : (
                      myStartups.map(st => (
                        <SelectItem key={st.id} value={String(st.id)}>{st.name}</SelectItem>
                      ))
                    )}
                    <SelectItem value="custom">Other (type below)</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  className="mt-2"
                  id="organization"
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value, organization_id: "custom" })}
                  placeholder="Organization name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="amount">Amount</Label>
                  <Input
                    id="amount"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="ex: 50k€-100k€"
                  />
                </div>

                <div>
                  <Label htmlFor="deadline">Deadline</Label>
                  <Input
                    id="deadline"
                    type="date"
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="organization">Organization</Label>
                  <Input
                    id="organization"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    placeholder="Organization name"
                  />
                </div>

                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="City, Country"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="requirements">Requirements</Label>
                <Textarea
                  id="requirements"
                  value={formData.requirements}
                  onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                  placeholder="Eligibility criteria and requirements"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="contact_name">Contact - Name</Label>
                  <Input
                    id="contact_name"
                    value={formData.contact_name}
                    onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                    placeholder="Contact name"
                  />
                </div>

                <div>
                  <Label htmlFor="contact_email">Contact - Email</Label>
                  <Input
                    id="contact_email"
                    type="email"
                    value={formData.contact_email}
                    onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                    placeholder="email@example.com"
                  />
                </div>

                <div>
                  <Label htmlFor="contact_phone">Contact - Phone</Label>
                  <Input
                    id="contact_phone"
                    value={formData.contact_phone}
                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                    placeholder="+33 1 23 45 67 89"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="website_url">Website</Label>
                  <Input
                    id="website_url"
                    type="url"
                    value={formData.website_url}
                    onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>

                <div>
                  <Label htmlFor="application_url">Application Link</Label>
                  <Input
                    id="application_url"
                    type="url"
                    value={formData.application_url}
                    onChange={(e) => setFormData({ ...formData, application_url: e.target.value })}
                    placeholder="https://apply.example.com"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-4 pt-4">
                <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={createOpportunity} disabled={!formData.title}>
                  Create opportunity
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de candidature */}
        <OpportunityApplicationModal
          isOpen={isApplicationModalOpen}
          onClose={() => setIsApplicationModalOpen(false)}
          opportunity={applicationOpportunity}
          onSuccess={(opportunityId) => {
            // Ajouter l'ID à la liste des opportunités appliquées
            setAppliedOpportunityIds(prev => new Set([...prev, opportunityId]));
          }}
        />
      </div>
    </ProtectedRoute>
  );
}
