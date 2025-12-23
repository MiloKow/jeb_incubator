"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
// import ReactMarkdown from "react-markdown";
// import remarkGfm from "remark-gfm";
import { ArrowLeft, MapPin, Calendar as CalendarIcon, Clock, Users, Eye, UserPlus } from "lucide-react";
import EventRegistrationModal from "@/components/ui/event-registration-modal";
import EventImage from "@/components/ui/event-image";

type Event = {
  id: number;
  name: string;
  description?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  location?: string | null;
  event_type?: string | null;
  is_published?: boolean;
  current_participants?: number;
  max_participants?: number | null;
  view_count?: number;
};

import { API_BASE_URL } from '@/lib/config';

// Function to get event type badge color according to your palette
const getEventTypeBadgeStyle = (eventType: string) => {
  if (!eventType) return { backgroundColor: '#EED5FB', color: '#4A1D3E' }
  
  switch (eventType.toLowerCase()) {
    case "conference":
    case "seminar":
      return { backgroundColor: '#C174F2', color: 'white' }
    case "workshop":
    case "training":
      return { backgroundColor: '#CB90F1', color: 'white' }
    case "networking":
    case "meetup":
      return { backgroundColor: '#F6AEAE', color: 'white' }
    case "competition":
    case "hackathon":
      return { backgroundColor: '#F18585', color: 'white' }
    case "demo day":
    case "pitch":
      return { backgroundColor: '#D5A8F2', color: 'white' }
    default:
      return { backgroundColor: '#EED5FB', color: '#4A1D3E' }
  }
}

export default function PublicEventDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRegistrationModalOpen, setIsRegistrationModalOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/events/${params.id}`);
        if (!res.ok) throw new Error(`Failed to fetch event: ${res.status}`);
        const data: Event = await res.json();
        setEvent(data);
        
        // Incrémenter les vues
        try {
          const viewRes = await fetch(`${API_BASE_URL}/events/${params.id}/view`, {
            method: 'POST',
          });
          if (viewRes.ok) {
            const viewData = await viewRes.json();
            // Mettre à jour le view_count dans les données de l'événement
            setEvent(prev => prev ? { ...prev, view_count: viewData.view_count } : prev);
          }
        } catch (viewError) {
          // Ignore les erreurs de vues pour ne pas affecter l'affichage
          console.warn('Failed to increment view count:', viewError);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to fetch event");
      } finally {
        setLoading(false);
      }
    };
    if (params?.id) load();
  }, [params?.id]);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('fr-FR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (dateString: string | null) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Handle registration modal
  const handleRegisterClick = () => {
    setIsRegistrationModalOpen(true);
  };

  const handleRegistrationSuccess = async () => {
    // Refresh event to update participant count
    if (params?.id) {
      try {
        const res = await fetch(`${API_BASE_URL}/events/${params.id}`);
        if (res.ok) {
          const data: Event = await res.json();
          setEvent(data);
        }
      } catch (e) {
        console.warn('Failed to refresh event data:', e);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#C174F2] to-[#CB90F1] rounded-full animate-pulse"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Loading event...</h3>
          <p className="text-gray-600">Please wait.</p>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Event not found</h3>
          <p className="text-gray-600 mb-4">{error || "This event does not exist or was removed."}</p>
          <Button onClick={() => router.push("/public/events")}>Back to events</Button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="max-w-4xl mx-auto px-6 pt-24 pb-16">
        {/* Event Image */}
        <div className="mb-8 overflow-hidden rounded-2xl shadow-sm relative h-60 sm:h-80 bg-gradient-to-br from-[#C174F2] to-[#CB90F1]">
          <EventImage 
            eventId={event.id}
            eventName={event.name}
            fill
            className="object-cover"
            apiBaseUrl={API_BASE_URL}
          />
          <div className="absolute bottom-6 left-6 z-10">
            <div className="bg-black bg-opacity-50 px-4 py-2 rounded-lg">
              <h1 className="text-3xl sm:text-4xl font-bold mb-2 text-white">{event.name}</h1>
            </div>
          </div>
        </div>

        {/* Back button */}
        <div className="mb-6">
          <Button variant="ghost" onClick={() => router.back()} className="px-0 text-gray-600 hover:text-[#C174F2]">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4 lg:hidden">{event.name}</h1>

            {/* Event details */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
              {event.event_type && (
                <Badge style={getEventTypeBadgeStyle(event.event_type)}>
                  {event.event_type}
                </Badge>
              )}
            </div>

            {/* Description */}
            <div className="prose prose-sm sm:prose-base max-w-none text-gray-800 mb-8">
              <div className="whitespace-pre-wrap">
                {event.description || "No description available for this event."}
              </div>
            </div>
          </div>

          {/* Sidebar with event info */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border p-6 sticky top-8">
              <h3 className="font-semibold text-gray-900 mb-4 text-lg">Event Information</h3>
              
              {/* Date and time */}
              {event.start_date && (
                <div className="flex items-start gap-3 mb-4">
                  <CalendarIcon className="h-5 w-5 text-[#C174F2] mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {formatDate(event.start_date)}
                    </p>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="h-3 w-3" />
                      {formatTime(event.start_date)}
                      {event.end_date && formatTime(event.end_date) !== formatTime(event.start_date) && (
                        <span> - {formatTime(event.end_date)}</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Location */}
              {event.location && (
                <div className="flex items-start gap-3 mb-4">
                  <MapPin className="h-5 w-5 text-[#C174F2] mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-900 font-medium">Location</p>
                    <p className="text-sm text-gray-600">{event.location}</p>
                  </div>
                </div>
              )}

              {/* Participants */}
              {(event.current_participants !== undefined || event.max_participants) && (
                <div className="flex items-start gap-3 mb-4">
                  <Users className="h-5 w-5 text-[#C174F2] mt-0.5" />
                  <div>
                    <p className="text-sm text-gray-900 font-medium">Participants</p>
                    <p className="text-sm text-gray-600">
                      {event.current_participants ?? 0}
                      {event.max_participants && ` / ${event.max_participants}`}
                    </p>
                  </div>
                </div>
              )}

              {/* Views */}
              <div className="flex items-center gap-2 text-sm text-gray-500 pt-4 border-t">
                <Eye className="h-3 w-3" />
                {event.view_count ?? 0} views
              </div>

              {/* Registration Button */}
              <div className="pt-4">
                <Button
                  onClick={handleRegisterClick}
                  className="w-full bg-[#C174F2] hover:bg-[#B060E1] text-white"
                  size="lg"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Register
                </Button>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Registration Modal */}
      {event && (
        <EventRegistrationModal
          event={event}
          isOpen={isRegistrationModalOpen}
          onClose={() => setIsRegistrationModalOpen(false)}
          onRegistrationSuccess={handleRegistrationSuccess}
        />
      )}
    </main>
  );
}