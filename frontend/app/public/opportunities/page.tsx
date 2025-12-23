"use client";

import { useState, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarDays, MapPin, Building, Euro, Eye, ExternalLink, Search, Send, User } from "lucide-react";
import { OpportunityApplicationModal } from "@/components/ui/opportunity-application-modal";
import { formatUrl } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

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
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  requirements?: string;
  website_url?: string;
  application_url?: string;
}

import { API_BASE_URL } from '@/lib/config';

export default function PublicOpportunitiesPage() {
  const { user, token } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isApplicationModalOpen, setIsApplicationModalOpen] = useState(false);
  const [appliedIds, setAppliedIds] = useState<Set<number>>(new Set());
  const [applicationOpportunity, setApplicationOpportunity] = useState<Opportunity | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");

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

  // Charger les IDs appliqués depuis le backend ou localStorage
  const fetchAppliedOpportunities = useCallback(async () => {
    try {
      if (user && token) {
        // Utilisateur connecté : récupérer depuis le backend
        const response = await fetch(`${API_BASE_URL}/my-applied-opportunities`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setAppliedIds(new Set(data.applied_opportunity_ids));
          return;
        }
      }
      
      // Utilisateur non connecté ou erreur : utiliser localStorage
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem('applied_opportunity_ids');
        if (raw) {
          const arr: number[] = JSON.parse(raw);
          setAppliedIds(new Set(arr));
        }
      }
    } catch (error) {
      console.error('Error loading applications:', error);
      // Fallback sur localStorage en cas d'erreur
      try {
        if (typeof window !== 'undefined') {
          const raw = localStorage.getItem('applied_opportunity_ids');
          if (raw) {
            const arr: number[] = JSON.parse(raw);
            setAppliedIds(new Set(arr));
          }
        }
      } catch {}
    }
  }, [user, token]);

  useEffect(() => {
    fetchOpportunities();
    fetchAppliedOpportunities();
  }, [fetchAppliedOpportunities]);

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

  // Filtrer les opportunités
  const filteredOpportunities = opportunities.filter(opp => {
    const matchesSearch = opp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         opp.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         opp.organization?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || opp.opportunity_type === filterType;
    
    return matchesSearch && matchesType && opp.is_active;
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

  // Quand l'application réussit, marquer l'opportunité comme appliquée
  const handleApplied = (opportunityId: number) => {
    setAppliedIds(prev => {
      const next = new Set([...prev, opportunityId]);
      
      // Pour les utilisateurs non connectés, sauvegarder dans localStorage
      if (!user || !token) {
        try {
          if (typeof window !== 'undefined') {
            localStorage.setItem('applied_opportunity_ids', JSON.stringify(Array.from(next)));
          }
        } catch {}
      }
      // Pour les utilisateurs connectés, l'info est automatiquement dans la DB
      // via la candidature qui vient d'être créée
      
      return next;
    });
  };

  // Ouvrir le détail si on a un hash #id
  useEffect(() => {
    if (!loading && opportunities.length > 0 && typeof window !== 'undefined') {
      const hash = window.location.hash;
      if (hash && hash.startsWith('#')) {
        const id = parseInt(hash.substring(1), 10);
        if (!isNaN(id)) {
          openOpportunityDetail(id);
        }
      }
    }
  }, [loading, opportunities]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading opportunities...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center text-red-600">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* En-tête */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Opportunities
        </h1>
        <p className="text-gray-600 text-lg">
          Discover funding opportunities, project calls and partnerships.
        </p>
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

      {/* Opportunités en vedette */}
      {opportunities.some(opp => opp.is_featured && opp.is_active) && (
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Featured</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {opportunities
              .filter(opp => opp.is_featured && opp.is_active)
              .slice(0, 4)
              .map((opportunity) => (
                <Card key={opportunity.id} className="hover:shadow-lg transition-shadow cursor-pointer border-2 border-yellow-200">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getTypeColor(opportunity.opportunity_type)}>
                            {getTypeLabel(opportunity.opportunity_type)}
                          </Badge>
                          <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                            Featured
                          </Badge>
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
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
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
                          {opportunity.view_count} vues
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
                        {appliedIds.has(opportunity.id) ? (
                          <Button variant="outline" disabled>
                            <Send className="h-4 w-4 mr-1" />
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
              ))}
          </div>
        </div>
      )}

      {/* Toutes les opportunités */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">All opportunities</h2>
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
                          <div className="flex items-center gap-2">
                            <Eye className="h-4 w-4" />
                            {opportunity.view_count} vues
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
                          {appliedIds.has(opportunity.id) ? (
                            <Button variant="outline" disabled>
                              <Send className="h-4 w-4 mr-1" />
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
                  {selectedOpportunity.category && (
                    <Badge variant="outline">{selectedOpportunity.category}</Badge>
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

                {/* Liens (sans bouton Candidater dans le détail) */}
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

      {/* Modal de candidature */}
      <OpportunityApplicationModal
        isOpen={isApplicationModalOpen}
        onClose={() => setIsApplicationModalOpen(false)}
        opportunity={applicationOpportunity}
        onSuccess={handleApplied}
      />
    </div>
  );
}
