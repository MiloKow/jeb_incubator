"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CheckCircle } from "lucide-react";

interface Opportunity {
  id: number;
  title: string;
  organization?: string;
  opportunity_type: string;
}

interface OpportunityApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunity: Opportunity | null;
  onSuccess?: (opportunityId: number) => void;
}

import { API_BASE_URL } from '@/lib/config';

export function OpportunityApplicationModal({ isOpen, onClose, opportunity, onSuccess }: OpportunityApplicationModalProps) {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    first_name: user?.name?.split(' ')[0] || "",
    last_name: user?.name?.split(' ').slice(1).join(' ') || "",
    email: user?.email || "",
    phone: "",
    company: "",
    motivation_letter: "",
    cv_url: "",
    portfolio_url: "",
    experience: "",
    pitch_deck_url: "",
    startup_id: null as number | null
  });

  const resetForm = () => {
    setFormData({
      first_name: user?.name?.split(' ')[0] || "",
      last_name: user?.name?.split(' ').slice(1).join(' ') || "",
      email: user?.email || "",
      phone: "",
      company: "",
      motivation_letter: "",
      cv_url: "",
      portfolio_url: "",
      experience: "",
      pitch_deck_url: "",
      startup_id: null
    });
    setError(null);
    setSuccess(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!opportunity) return;

    setLoading(true);
    setError(null);

    try {
      const endpoint = token 
        ? `${API_BASE_URL}/opportunities/${opportunity.id}/applications`
        : `${API_BASE_URL}/opportunities/${opportunity.id}/applications/anonymous`;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...formData,
          opportunity_id: opportunity.id
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Error sending application');
      }

      setSuccess(true);
      if (onSuccess) {
        onSuccess(opportunity.id);
      }
      setTimeout(() => {
        handleClose();
      }, 2000);
    } catch (error) {
      console.error('Error:', error);
      setError(error instanceof Error ? error.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = formData.first_name && formData.last_name && formData.email && formData.motivation_letter;

  if (!opportunity) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
              <DialogTitle>Apply for: {opportunity.title}</DialogTitle>
          {opportunity.organization && (
            <p className="text-sm text-gray-600">{opportunity.organization}</p>
          )}
        </DialogHeader>

        {success ? (
          <div className="text-center py-8">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-green-700 mb-2">
              Application sent successfully!
            </h3>
            <p className="text-gray-600">
              We will contact you soon regarding your application.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {!user && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  You are applying as a guest. Create an account to track your applications.
                </AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_name">First Name *</Label>
                <Input
                  id="first_name"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  placeholder="Your first name"
                />
              </div>

              <div>
                <Label htmlFor="last_name">Last Name *</Label>
                <Input
                  id="last_name"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  placeholder="Your last name"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="votre.email@example.com"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+33 1 23 45 67 89"
                />
              </div>

              <div>
                <Label htmlFor="company">Company/Startup</Label>
                <Input
                  id="company"
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  placeholder="Your company name"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="motivation_letter">Cover Letter *</Label>
              <Textarea
                id="motivation_letter"
                value={formData.motivation_letter}
                onChange={(e) => setFormData({ ...formData, motivation_letter: e.target.value })}
                placeholder="Explain why you are interested in this opportunity..."
                rows={4}
              />
            </div>

            <div>
              <Label htmlFor="experience">Relevant Experience</Label>
              <Textarea
                id="experience"
                value={formData.experience}
                onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                placeholder="Describe your relevant experience..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="cv_url">CV Link</Label>
                <Input
                  id="cv_url"
                  type="url"
                  value={formData.cv_url}
                  onChange={(e) => setFormData({ ...formData, cv_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>

              <div>
                <Label htmlFor="portfolio_url">Portfolio</Label>
                <Input
                  id="portfolio_url"
                  type="url"
                  value={formData.portfolio_url}
                  onChange={(e) => setFormData({ ...formData, portfolio_url: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </div>

            {opportunity.opportunity_type === 'funding' && (
              <div>
                <Label htmlFor="pitch_deck_url">Pitch Deck</Label>
                <Input
                  id="pitch_deck_url"
                  type="url"
                  value={formData.pitch_deck_url}
                  onChange={(e) => setFormData({ ...formData, pitch_deck_url: e.target.value })}
                  placeholder="https://... (lien vers votre pitch deck)"
                />
              </div>
            )}

            <div className="flex justify-end gap-4 pt-4">
              <Button variant="outline" onClick={handleClose} disabled={loading}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={!isFormValid || loading}>
                {loading ? 'Sending...' : 'Send Application'}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
