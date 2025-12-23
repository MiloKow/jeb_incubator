"use client";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/contexts/AuthContext";
import { formatUrl } from "@/lib/utils";
import { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarDays, MapPin, Building, Euro, Eye, ExternalLink, Search, Users, Mail, Phone, Clock } from "lucide-react";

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

interface Application {
  id: number;
  opportunity_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  company?: string;
  motivation_letter?: string;
  cv_url?: string;
  portfolio_url?: string;
  experience?: string;
  pitch_deck_url?: string;
  status: string;
  application_date: string;
  reviewed_at?: string;
  notes?: string;
}


interface EditData {
  title: string;
  description: string;
  opportunity_type: string;
  amount: string;
  deadline: string;
  organization: string;
  location: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  requirements: string;
  website_url: string;
  application_url: string;
  is_active: boolean;
  is_featured: boolean;
}

import { API_BASE_URL } from '@/lib/config';

function AdminOpportunitiesPageContent() {
  const { token, user } = useAuth();
  const searchParams = useSearchParams();
  const onlyId = searchParams.get('id');
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [isOpportunityModalOpen, setIsOpportunityModalOpen] = useState(false);
  const [isApplicationModalOpen, setIsApplicationModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editData, setEditData] = useState<Partial<EditData>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [updateNotes, setUpdateNotes] = useState("");

  // Charger les opportunités
  const fetchOpportunities = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}/opportunities`);
      if (!response.ok) {
        throw new Error('Error loading opportunities');
      }

      const data = await response.json();
      // Restreindre à mes opportunités et à l'ID demandé si présent
      const mine = data.filter((o: Opportunity) => o.created_by === user?.id);
      const filtered = onlyId ? mine.filter((o: Opportunity) => String(o.id) === onlyId) : mine;
      setOpportunities(filtered);
    } catch (error) {
      console.error('Error:', error);
      setError(error instanceof Error ? error.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }, [onlyId, user]);

  // Charger les candidatures d'une opportunité
  const fetchApplications = async (opportunityId: number) => {
    if (!token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/opportunities/${opportunityId}/applications`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Error loading applications');
      }

      const data = await response.json();
      setApplications(data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  const openOpportunityDetail = async (opportunity: Opportunity) => {
    setSelectedOpportunity(opportunity);
    setIsOpportunityModalOpen(true);
    await fetchApplications(opportunity.id);
  };

  const openEditModal = () => {
    if (!selectedOpportunity) return;
    setEditData({
      title: selectedOpportunity.title || "",
      description: selectedOpportunity.description || "",
      opportunity_type: selectedOpportunity.opportunity_type || "funding",
      amount: selectedOpportunity.amount || "",
      deadline: selectedOpportunity.deadline ? selectedOpportunity.deadline.split('T')[0] : "",
      organization: selectedOpportunity.organization || "",
      location: selectedOpportunity.location || "",
      contact_name: selectedOpportunity.contact_name || "",
      contact_email: selectedOpportunity.contact_email || "",
      contact_phone: selectedOpportunity.contact_phone || "",
      requirements: selectedOpportunity.requirements || "",
      website_url: selectedOpportunity.website_url || "",
      application_url: selectedOpportunity.application_url || "",
      is_active: selectedOpportunity.is_active,
      is_featured: selectedOpportunity.is_featured,
    });
    setIsEditModalOpen(true);
  };

  const saveEdit = async () => {
    if (!token || !selectedOpportunity) return;
    try {
      const payload = {
        ...editData,
        deadline: editData.deadline ? new Date(editData.deadline).toISOString() : null
      };
      const res = await fetch(`${API_BASE_URL}/opportunities/${selectedOpportunity.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        await fetchOpportunities();
        const updated = opportunities.find(o => o.id === selectedOpportunity.id);
        if (updated) setSelectedOpportunity(updated);
        setIsEditModalOpen(false);
      } else {
        console.error('Failed to update opportunity');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const openApplicationDetail = (application: Application) => {
    setSelectedApplication(application);
    setUpdateNotes(application.notes || "");
    setIsApplicationModalOpen(true);
  };

  const updateApplicationStatus = async (applicationId: number, status: string) => {
    if (!token) return;

    try {
      const response = await fetch(`${API_BASE_URL}/opportunity-applications/${applicationId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, notes: updateNotes })
      });

      if (!response.ok) {
        throw new Error('Error updating application');
      }

      // Recharger les candidatures
      if (selectedOpportunity) {
        await fetchApplications(selectedOpportunity.id);
      }
      setIsApplicationModalOpen(false);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const filteredOpportunities = opportunities.filter(opp =>
    opp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    opp.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    opp.organization?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'reviewed': return 'bg-blue-100 text-blue-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'reviewed': return 'Reviewed';
      case 'accepted': return 'Accepted';
      case 'rejected': return 'Rejected';
      default: return status;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'funding': return 'bg-green-100 text-green-800';
      case 'project_call': return 'bg-blue-100 text-blue-800';
      case 'contact': return 'bg-purple-100 text-purple-800';
      case 'job': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'funding': return 'Funding';
      case 'project_call': return 'Project Call';
      case 'contact': return 'Contact';
      case 'job': return 'Job';
      default: return type;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Opportunities Management
          </h1>
          <p className="text-gray-600 mt-2">
            Manage opportunities and their applications.
          </p>
        </div>

        {/* Recherche */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search opportunities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Statistiques rapides */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-gray-900">{opportunities.length}</div>
              <div className="text-sm text-gray-600">Total opportunities</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-600">
                {opportunities.filter(opp => opp.is_active).length}
              </div>
              <div className="text-sm text-gray-600">Active</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-yellow-600">
                {opportunities.filter(opp => opp.is_featured).length}
              </div>
              <div className="text-sm text-gray-600">Featured</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-600">
                {opportunities.reduce((sum, opp) => sum + opp.view_count, 0)}
              </div>
              <div className="text-sm text-gray-600">Total views</div>
            </CardContent>
          </Card>
        </div>

        {/* Liste des opportunités */}
        <div className="grid gap-6">
          {filteredOpportunities.map((opportunity) => (
            <Card key={opportunity.id} className="hover:shadow-lg transition-shadow">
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
                      {!opportunity.is_active && (
                        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                          Inactive
                        </Badge>
                      )}
                      {opportunity.category && (
                        <Badge variant="outline">{opportunity.category}</Badge>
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
                    <div className="flex items-center gap-1">
                      <Eye className="h-4 w-4" />
                      {opportunity.view_count} views
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      {opportunity.application_count} candidatures
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => openOpportunityDetail(opportunity)}
                  >
                    Manage
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Modal de gestion d'opportunité */}
        <Dialog open={isOpportunityModalOpen} onOpenChange={setIsOpportunityModalOpen}>
          <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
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
                    {selectedOpportunity.category && (
                      <Badge variant="outline">{selectedOpportunity.category}</Badge>
                    )}
                  </div>
                  <DialogTitle className="text-2xl">{selectedOpportunity.title}</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="details" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="details">Details</TabsTrigger>
                    <TabsTrigger value="applications">
                      Applications ({selectedOpportunity?.application_count || 0})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="details" className="space-y-6">
                    {/* Opportunity details */}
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

                    <div>
                      <Label className="text-sm font-medium">Description</Label>
                      <p className="text-sm text-gray-600 mt-1">{selectedOpportunity.description}</p>
                    </div>

                    {selectedOpportunity.requirements && (
                      <div>
                        <Label className="text-sm font-medium">Requirements</Label>
                        <p className="text-sm text-gray-600 mt-1">{selectedOpportunity.requirements}</p>
                      </div>
                    )}
                    {/* Actions d'édition */}
                    <div className="pt-4">
                      <Button variant="outline" onClick={openEditModal}>Edit opportunity</Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="applications" className="space-y-4">
                    {applications.length === 0 ? (
                      <div className="text-center py-8">
                        <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600">No applications for this opportunity.</p>
                      </div>
                    ) : (
                      applications.map((application) => (
                        <Card key={application.id} className="hover:shadow-md transition-shadow">
                          <CardContent className="p-6">
                            <div className="flex justify-between items-start gap-4">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge className={getStatusColor(application.status)}>
                                    {getStatusLabel(application.status)}
                                  </Badge>
                                </div>
                                <h4 className="font-semibold text-lg">
                                  {application.first_name} {application.last_name}
                                </h4>
                                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 mt-3 text-sm text-gray-600">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Mail className="h-4 w-4 flex-shrink-0" />
                                    <span className="truncate">{application.email}</span>
                                  </div>
                                  {application.phone && (
                                    <div className="flex items-center gap-2 min-w-0">
                                      <Phone className="h-4 w-4 flex-shrink-0" />
                                      <span className="truncate">{application.phone}</span>
                                    </div>
                                  )}
                                  {application.company && (
                                    <div className="flex items-center gap-2 min-w-0">
                                      <Building className="h-4 w-4 flex-shrink-0" />
                                      <span className="truncate">{application.company}</span>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Clock className="h-4 w-4 flex-shrink-0" />
                                    <span className="truncate">{formatDate(application.application_date)}</span>
                                  </div>
                                </div>
                              </div>
                              <Button
                                variant="outline"
                                onClick={() => openApplicationDetail(application)}
                              >
                                Review
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </TabsContent>
                </Tabs>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal d'édition d'opportunité */}
        <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Opportunity</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input id="title" value={editData.title || ''} onChange={(e) => setEditData({ ...editData, title: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" rows={3} value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="opportunity_type">Type *</Label>
                  <Select value={editData.opportunity_type} onValueChange={(value) => setEditData({ ...editData, opportunity_type: value })}>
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
                  <Label htmlFor="deadline">Deadline</Label>
                  <Input id="deadline" type="date" value={editData.deadline || ''} onChange={(e) => setEditData({ ...editData, deadline: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="amount">Amount</Label>
                  <Input id="amount" value={editData.amount || ''} onChange={(e) => setEditData({ ...editData, amount: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input id="location" value={editData.location || ''} onChange={(e) => setEditData({ ...editData, location: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="contact_name">Contact - Name</Label>
                  <Input id="contact_name" value={editData.contact_name || ''} onChange={(e) => setEditData({ ...editData, contact_name: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="contact_email">Contact - Email</Label>
                  <Input id="contact_email" type="email" value={editData.contact_email || ''} onChange={(e) => setEditData({ ...editData, contact_email: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="contact_phone">Contact - Phone</Label>
                  <Input id="contact_phone" value={editData.contact_phone || ''} onChange={(e) => setEditData({ ...editData, contact_phone: e.target.value })} />
                </div>
              </div>

              <div>
                <Label htmlFor="requirements">Requirements</Label>
                <Textarea id="requirements" rows={3} value={editData.requirements || ''} onChange={(e) => setEditData({ ...editData, requirements: e.target.value })} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="website_url">Website</Label>
                  <Input id="website_url" type="url" value={editData.website_url || ''} onChange={(e) => setEditData({ ...editData, website_url: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="application_url">Application link</Label>
                  <Input id="application_url" type="url" value={editData.application_url || ''} onChange={(e) => setEditData({ ...editData, application_url: e.target.value })} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Input id="is_active" type="checkbox" checked={!!editData.is_active} onChange={(e) => setEditData({ ...editData, is_active: e.target.checked })} />
                  <Label htmlFor="is_active">Active</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Input id="is_featured" type="checkbox" checked={!!editData.is_featured} onChange={(e) => setEditData({ ...editData, is_featured: e.target.checked })} />
                  <Label htmlFor="is_featured">Featured</Label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
                <Button onClick={saveEdit}>Save changes</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        {/* Modal de détail de candidature */}
        <Dialog open={isApplicationModalOpen} onOpenChange={setIsApplicationModalOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            {selectedApplication && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className={getStatusColor(selectedApplication.status)}>
                      {getStatusLabel(selectedApplication.status)}
                    </Badge>
                  </div>
                  <DialogTitle className="text-2xl">
                    Application from {selectedApplication.first_name} {selectedApplication.last_name}
                  </DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                  {/* Informations de contact */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Contact Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium">Email</Label>
                        <p className="text-sm text-gray-600">{selectedApplication.email}</p>
                      </div>
                      {selectedApplication.phone && (
                        <div>
                          <Label className="text-sm font-medium">Phone</Label>
                          <p className="text-sm text-gray-600">{selectedApplication.phone}</p>
                        </div>
                      )}
                      {selectedApplication.company && (
                        <div>
                          <Label className="text-sm font-medium">Company</Label>
                          <p className="text-sm text-gray-600">{selectedApplication.company}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Cover Letter */}
                  {selectedApplication.motivation_letter && (
                    <div>
                      <Label className="text-sm font-medium">Cover Letter</Label>
                      <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">
                        {selectedApplication.motivation_letter}
                      </p>
                    </div>
                  )}

                  {/* Experience */}
                  {selectedApplication.experience && (
                    <div>
                      <Label className="text-sm font-medium">Experience</Label>
                      <p className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">
                        {selectedApplication.experience}
                      </p>
                    </div>
                  )}

                  {/* Liens */}
                  <div className="space-y-2">
                    {selectedApplication.cv_url && (
                      <div>
                        <Label className="text-sm font-medium">CV</Label>
                        <p>
                          <a 
                            href={formatUrl(selectedApplication.cv_url)} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline flex items-center gap-1"
                          >
                            <ExternalLink className="h-3 w-3" />
                            View CV
                          </a>
                        </p>
                      </div>
                    )}
                    {selectedApplication.portfolio_url && (
                      <div>
                        <Label className="text-sm font-medium">Portfolio</Label>
                        <p>
                          <a 
                            href={formatUrl(selectedApplication.portfolio_url)} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline flex items-center gap-1"
                          >
                            <ExternalLink className="h-3 w-3" />
                            View Portfolio
                          </a>
                        </p>
                      </div>
                    )}
                    {selectedApplication.pitch_deck_url && (
                      <div>
                        <Label className="text-sm font-medium">Pitch Deck</Label>
                        <p>
                          <a 
                            href={formatUrl(selectedApplication.pitch_deck_url)} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline flex items-center gap-1"
                          >
                            <ExternalLink className="h-3 w-3" />
                            View Pitch Deck
                          </a>
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Evaluation Notes */}
                  <div>
                    <Label htmlFor="notes">Evaluation Notes</Label>
                    <Textarea
                      id="notes"
                      value={updateNotes}
                      onChange={(e) => setUpdateNotes(e.target.value)}
                      placeholder="Add your evaluation notes..."
                      rows={3}
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-4">
                    <Button
                      onClick={() => updateApplicationStatus(selectedApplication.id, 'accepted')}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      Accept
                    </Button>
                    <Button
                      onClick={() => updateApplicationStatus(selectedApplication.id, 'rejected')}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      Reject
                    </Button>
                    <Button
                      onClick={() => updateApplicationStatus(selectedApplication.id, 'reviewed')}
                      variant="outline"
                    >
                      Mark as Reviewed
                    </Button>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </ProtectedRoute>
  );
}

export default function AdminOpportunitiesPage() {
  return (
    <Suspense fallback={
      <ProtectedRoute requiredRole="founder">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="text-center">Loading...</div>
        </div>
      </ProtectedRoute>
    }>
      <AdminOpportunitiesPageContent />
    </Suspense>
  );
}

// Modal d'édition (en bas du fichier, dans le même composant)
// Injecté dans le JSX principal juste après </Dialog> du modal d'opportunité
