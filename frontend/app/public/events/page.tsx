"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Calendar, MapPin, Clock, Users, ArrowRight, UserPlus } from "lucide-react";
import EventImage from "@/components/ui/event-image";
import EventRegistrationModal from "@/components/ui/event-registration-modal";

interface Event {
  id: number;
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  location: string;
  event_type: string;
  current_participants?: number;
  max_participants?: number;
  registration_required?: boolean;
  is_published?: boolean;
}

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

export default function PublicEventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isRegistrationModalOpen, setIsRegistrationModalOpen] = useState(false);

  // Fetch events from API
  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/events`);
      if (!response.ok) {
        throw new Error('Failed to fetch events');
      }
      const data = await response.json();
      // Filter only published events
      setEvents(data.filter((event: Event) => event.is_published !== false));
    } catch (error) {
      console.error('Error fetching events:', error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load events on component mount
  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Filter events by search
  const filteredEvents = events.filter(event =>
    event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (event.event_type && event.event_type.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (event.location && event.location.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Function to format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateString: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Navigate to event detail page
  const handleEventClick = (eventId: number) => {
    router.push(`/public/events/${eventId}`);
  };

  // Handle registration modal
  const handleRegisterClick = (event: Event, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent navigation to detail page
    setSelectedEvent(event);
    setIsRegistrationModalOpen(true);
  };

  const handleRegistrationSuccess = () => {
    // Refresh events to update participant count
    fetchEvents();
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="max-w-7xl mx-auto px-6 pt-24 pb-16">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
            Upcoming <span className="text-[#C174F2]">Events</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Discover conferences, workshops, and networking opportunities in our community
          </p>
        </div>

        {/* Search bar */}
        <div className="max-w-md mx-auto mb-12">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search events..."
              className="pl-10 bg-white/80 backdrop-blur-sm border-gray-200 focus:border-[#C174F2] focus:ring-[#C174F2]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Events grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <div className="h-48 bg-gray-200 animate-pulse" />
                <CardHeader>
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-16">
            <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No events found</h3>
            <p className="text-gray-600">
              {searchTerm ? "Try adjusting your search terms." : "No events are currently scheduled."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => (
              <div 
                key={event.id}
                className="cursor-pointer"
                onClick={() => handleEventClick(event.id)}
              >
                <Card className="overflow-hidden transition-all duration-300 hover:shadow-lg hover:scale-105 bg-white/80 backdrop-blur-sm border-gray-200">
                  {/* Event image */}
                  <div className="h-48 bg-gradient-to-br from-[#C174F2] to-[#CB90F1] relative overflow-hidden">
                    <EventImage
                      eventId={event.id}
                      eventName={event.name}
                      fill
                      className="object-cover"
                      apiBaseUrl={API_BASE_URL}
                    />
                    <div className="absolute top-3 left-3 pointer-events-none">
                      <Badge style={getEventTypeBadgeStyle(event.event_type)}>
                        {event.event_type || "General"}
                      </Badge>
                    </div>
                    {event.registration_required && (
                      <div className="absolute top-3 right-3 pointer-events-none">
                        <Badge variant="secondary" className="bg-white/90 text-gray-700">
                          Registration required
                        </Badge>
                      </div>
                    )}
                  </div>

                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg text-gray-900 line-clamp-2">
                      {event.name}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(event.start_date)}
                      </div>
                      {event.start_date && (
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTime(event.start_date)}
                        </div>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="pt-0">
                    {event.location && (
                      <div className="flex items-center gap-1 text-sm text-gray-600 mb-2">
                        <MapPin className="h-3 w-3" />
                        {event.location}
                      </div>
                    )}

                    <p className="text-gray-700 text-sm line-clamp-2 mb-3">
                      {event.description || "No description available"}
                    </p>

                    <div className="flex items-center justify-between">
                      {(event.current_participants !== undefined || event.max_participants) && (
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <Users className="h-3 w-3" />
                          <span>
                            {event.current_participants ?? 0}
                            {event.max_participants && `/${event.max_participants}`}
                          </span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={(e) => handleRegisterClick(event, e)}
                          className="bg-[#C174F2] hover:bg-[#B060E1] text-white text-sm h-8 px-3"
                        >
                          <UserPlus className="h-3 w-3 mr-1" />
                          Register
                        </Button>
                        <div className="flex items-center gap-1 text-[#C174F2] text-sm pointer-events-none">
                          <span>Details</span>
                          <ArrowRight className="h-3 w-3" />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Registration Modal */}
      {selectedEvent && (
        <EventRegistrationModal
          event={selectedEvent}
          isOpen={isRegistrationModalOpen}
          onClose={() => {
            setIsRegistrationModalOpen(false);
            setSelectedEvent(null);
          }}
          onRegistrationSuccess={handleRegistrationSuccess}
        />
      )}
    </main>
  );
}
