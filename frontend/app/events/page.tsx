"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, MapPin, Clock, Calendar, List } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import EventImage from "@/components/ui/event-image";
import { API_BASE_URL } from '@/lib/config';

// Types pour les événements basés sur la réponse API backend
interface Event {
  id: number;
  name: string;
  description: string;
  event_date: string;
  location: string;
  event_type: string;
}

export default function EventsPage() {
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<Event[]>([]);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');

  // API base URL

  // Fetch events from API
  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/events`);
      if (!response.ok) {
        throw new Error('Failed to fetch events');
      }
      const data = await response.json();
      setEvents(data);
    } catch (error) {
      console.error('Error fetching events:', error);
      setError('Failed to load events. Please check if the backend is running.');
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL]);

  // Load events on component mount
  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Get the start of the current month
  const getMonthStart = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  };


  // Get the start of the calendar grid (includes previous month's days)
  const getCalendarStart = (date: Date) => {
    const monthStart = getMonthStart(date);
    const startDate = new Date(monthStart);
    startDate.setDate(startDate.getDate() - monthStart.getDay());
    return startDate;
  };

  // Get all days to display in the calendar grid (6 weeks)
  const getCalendarDays = () => {
    const startDate = getCalendarStart(currentDate);
    const days = [];

    for (let i = 0; i < 42; i++) { // 6 weeks × 7 days
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      days.push(date);
    }

    return days;
  };

  // Get events for a specific date
  const getEventsForDate = (date: Date) => {
    return events.filter(event => {
      if (!event.event_date) return false;

      const eventDate = new Date(event.event_date);
      return (
        eventDate.getDate() === date.getDate() &&
        eventDate.getMonth() === date.getMonth() &&
        eventDate.getFullYear() === date.getFullYear()
      );
    });
  };

  // Check if a date is in the current month
  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === currentDate.getMonth();
  };

  // Check if a date is today
  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  // Navigate to previous month
  const previousMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  // Navigate to next month
  const nextMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  // Handle day click
  const handleDayClick = (date: Date) => {
    const dayEvents = getEventsForDate(date);
    if (dayEvents.length > 0) {
      setSelectedDate(date);
      setSelectedEvents(dayEvents);
    }
  };

  // Handle event click
  const handleEventClick = (event: Event, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
    }
    router.push(`/public/events/${event.id}`);
  };

  // Function to get event type badge color
  const getEventTypeBadgeStyle = (eventType: string) => {
    if (!eventType) return { backgroundColor: '#EED5FB', color: '#4A1D3E' };

    switch (eventType.toLowerCase()) {
      case "conference":
      case "seminar":
        return { backgroundColor: '#C174F2', color: 'white' };
      case "workshop":
      case "training":
        return { backgroundColor: '#CB90F1', color: 'white' };
      case "networking":
      case "meetup":
        return { backgroundColor: '#F6AEAE', color: 'white' };
      case "competition":
      case "hackathon":
        return { backgroundColor: '#F18585', color: 'white' };
      case "demo day":
      case "pitch":
        return { backgroundColor: '#D5A8F2', color: 'white' };
      default:
        return { backgroundColor: '#EED5FB', color: '#4A1D3E' };
    }
  };

  // Format date for display
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Get events sorted by date for list view
  const getSortedEvents = () => {
    return events
      .filter(event => event.event_date) // Only events with dates
      .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
  };

  // Group events by date for list view
  const getGroupedEvents = () => {
    const sortedEvents = getSortedEvents();
    const grouped: { [key: string]: Event[] } = {};

    sortedEvents.forEach(event => {
      const eventDate = new Date(event.event_date);
      const dateKey = eventDate.toDateString();

      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(event);
    });

    return grouped;
  };

  const monthYear = currentDate.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Events {viewMode === 'calendar' ? 'Calendar' : 'List'}
              </h1>
              <p className="text-gray-600">
                {viewMode === 'calendar'
                  ? 'View events in calendar format - click on days with events to see details'
                  : 'View all events sorted by date in list format'
                }
              </p>
            </div>

            {/* View Mode Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <Button
                variant="ghost"
                size="default"
                onClick={() => setViewMode('calendar')}
                className={`flex items-center gap-2 px-3 py-1.5 text-sm ${
                  viewMode === 'calendar'
                    ? 'text-white'
                    : 'text-gray-700 hover:text-gray-900'
                }`}
                style={viewMode === 'calendar' ? { backgroundColor: 'rgb(193, 116, 242)' } : {}}
              >
                <Calendar className="h-4 w-4" />
                Calendar
              </Button>
              <Button
                variant="ghost"
                size="default"
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-2 px-3 py-1.5 text-sm ${
                  viewMode === 'list'
                    ? 'text-white'
                    : 'text-gray-700 hover:text-gray-900'
                }`}
                style={viewMode === 'list' ? { backgroundColor: 'rgb(193, 116, 242)' } : {}}
              >
                <List className="h-4 w-4" />
                List
              </Button>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Calendar View */}
        {viewMode === 'calendar' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-bold text-gray-900">
                  {monthYear}
                </CardTitle>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="default"
                    onClick={previousMonth}
                    className="p-2"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="default"
                    onClick={nextMonth}
                    className="p-2"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-4">
                <div className="grid grid-cols-7 gap-1">
                  {weekDays.map((day) => (
                    <div key={day} className="p-2 text-center font-semibold text-gray-500">
                      {day}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {[...Array(42)].map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full" />
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                {/* Week day headers */}
                <div className="grid grid-cols-7 gap-1">
                  {weekDays.map((day) => (
                    <div key={day} className="p-3 text-center font-semibold text-gray-500 border-b">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar days */}
                <div className="grid grid-cols-7 gap-1">
                  {getCalendarDays().map((day, index) => {
                    const dayEvents = getEventsForDate(day);
                    const hasEvents = dayEvents.length > 0;
                    const isCurrentMonthDay = isCurrentMonth(day);
                    const isTodayDay = isToday(day);

                    return (
                      <div
                        key={index}
                        className={`
                          min-h-24 p-2 border border-gray-200 transition-colors cursor-pointer
                          ${!isCurrentMonthDay ? 'bg-gray-50 text-gray-400' : 'bg-white hover:bg-gray-50'}
                          ${isTodayDay ? 'bg-blue-50 border-blue-200' : ''}
                          ${hasEvents ? 'hover:bg-purple-50 border-purple-200' : ''}
                        `}
                        onClick={() => handleDayClick(day)}
                      >
                        <div className="flex flex-col h-full">
                          <div className={`
                            text-sm font-medium mb-1
                            ${isTodayDay ? 'text-blue-600' : isCurrentMonthDay ? 'text-gray-900' : 'text-gray-400'}
                          `}>
                            {day.getDate()}
                          </div>

                          {hasEvents && (
                            <div className="flex-1 space-y-1">
                              {dayEvents.slice(0, 2).map((event) => (
                                <div
                                  key={event.id}
                                  className="text-xs p-1 rounded text-white bg-purple-500 truncate hover:bg-purple-600 cursor-pointer transition-colors"
                                  title={event.name}
                                  onClick={(e) => handleEventClick(event, e)}
                                >
                                  {event.name}
                                </div>
                              ))}
                              {dayEvents.length > 2 && (
                                <div className="text-xs text-purple-600 font-medium">
                                  +{dayEvents.length - 2} more
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        )}

        {/* List View */}
        {viewMode === 'list' && (
          <div className="space-y-6">
            {loading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Card key={i}>
                    <CardContent className="p-6">
                      <Skeleton className="h-6 w-32 mb-4" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <>
                {Object.keys(getGroupedEvents()).length === 0 ? (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <div className="text-gray-500">
                        <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                        <h3 className="text-lg font-medium mb-2">No Events Scheduled</h3>
                        <p className="text-sm">There are currently no events with scheduled dates.</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  Object.entries(getGroupedEvents()).map(([dateKey, dayEvents]) => {
                    const date = new Date(dateKey);
                    const isUpcoming = date >= new Date();
                    const isPast = date < new Date();

                    return (
                      <Card key={dateKey} className={isPast ? 'opacity-60' : ''}>
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <CardTitle className="text-lg font-semibold text-gray-900">
                                {formatDate(date)}
                              </CardTitle>
                              <p className="text-sm text-gray-500 mt-1">
                                {dayEvents.length} event{dayEvents.length !== 1 ? 's' : ''}
                                {isPast && ' (Past)'}
                                {isUpcoming && date.toDateString() === new Date().toDateString() && ' (Today)'}
                              </p>
                            </div>
                            {isPast && (
                              <Badge variant="secondary" className="text-xs">
                                Past
                              </Badge>
                            )}
                            {isUpcoming && date.toDateString() === new Date().toDateString() && (
                              <Badge className="text-xs bg-blue-500">
                                Today
                              </Badge>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="space-y-4">
                            {dayEvents.map((event) => (
                              <div
                                key={event.id}
                                className="border-l-4 border-purple-500 pl-4 py-2 cursor-pointer hover:bg-gray-50 transition-colors rounded-r-lg"
                                onClick={() => handleEventClick(event)}
                              >
                                <div className="flex gap-4">
                                  {/* Event Image */}
                                  <div className="flex-shrink-0 relative">
                                    <EventImage
                                      eventId={event.id}
                                      eventName={event.name}
                                      width={96}
                                      height={96}
                                      className="object-cover rounded-lg shadow-sm"
                                      apiBaseUrl={API_BASE_URL}
                                    />
                                  </div>

                                  {/* Event Content */}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between mb-2">
                                      <h4 className="font-medium text-gray-900 truncate pr-2">{event.name}</h4>
                                      {event.event_type && (
                                        <Badge
                                          style={getEventTypeBadgeStyle(event.event_type)}
                                          className="ml-2 text-xs flex-shrink-0"
                                        >
                                          {event.event_type}
                                        </Badge>
                                      )}
                                    </div>

                                    {event.description && (
                                      <p className="text-gray-600 text-sm mb-2 line-clamp-2">{event.description}</p>
                                    )}

                                    <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                      {event.location && (
                                        <div className="flex items-center">
                                          <MapPin className="h-4 w-4 mr-1" />
                                          <span className="truncate">{event.location}</span>
                                        </div>
                                      )}

                                      {event.event_date && (
                                        <div className="flex items-center">
                                          <Clock className="h-4 w-4 mr-1" />
                                          <span>
                                            {new Date(event.event_date).toLocaleTimeString('en-US', {
                                              hour: '2-digit',
                                              minute: '2-digit',
                                              hour12: true
                                            })}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </>
            )}
          </div>
        )}

        {/* Event Details Dialog */}
        <Dialog open={selectedDate !== null} onOpenChange={() => setSelectedDate(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                Events for {selectedDate && formatDate(selectedDate)}
              </DialogTitle>
              <DialogDescription>
                {selectedEvents.length} event(s) on this day
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {selectedEvents.map((event) => (
                <Card
                  key={event.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => handleEventClick(event)}
                >
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      {/* Event Image */}
                      <div className="flex-shrink-0 relative">
                        <EventImage
                          eventId={event.id}
                          eventName={event.name}
                          width={80}
                          height={80}
                          className="object-cover rounded-lg shadow-sm"
                          apiBaseUrl={API_BASE_URL}
                        />
                      </div>

                      {/* Event Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg text-gray-900 mb-2">
                              {event.name}
                            </h3>
                            {event.event_type && (
                              <Badge style={getEventTypeBadgeStyle(event.event_type)} className="mb-2">
                                {event.event_type}
                              </Badge>
                            )}
                          </div>
                        </div>

                        {event.description && (
                          <p className="text-gray-600 text-sm mb-3">
                            {event.description}
                          </p>
                        )}

                        <div className="space-y-2 text-sm text-gray-600">
                          {event.location && (
                            <div className="flex items-center">
                              <MapPin className="h-4 w-4 mr-2" />
                              <span>{event.location}</span>
                            </div>
                          )}

                          {event.event_date && (
                            <div className="flex items-center">
                              <Clock className="h-4 w-4 mr-2" />
                              <span>
                                {new Date(event.event_date).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        {/* Legend - Only for Calendar View */}
        {!loading && viewMode === 'calendar' && (
          <Card className="mt-6">
            <CardContent className="p-4">
              <div className="flex items-center justify-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-blue-100 border border-blue-200 rounded mr-2"></div>
                  <span>Today</span>
                </div>
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-purple-500 rounded mr-2"></div>
                  <span>Has Events</span>
                </div>
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-gray-100 border border-gray-200 rounded mr-2"></div>
                  <span>No Events</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
