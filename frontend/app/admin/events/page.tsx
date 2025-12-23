"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import jsPDF from 'jspdf';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Plus, Edit, Trash2, Search, Calendar, MapPin, Download, CheckCircle, XCircle } from "lucide-react"
import { API_BASE_URL } from "@/lib/config"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"

// Types pour les événements basés sur votre modèle Event
interface Event {
  id: number
  name: string
  description: string
  start_date: string
  end_date: string
  location: string
  event_type: string
}

export default function AdminEventsPage() {
  const router = useRouter()
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<Event | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [eventToDelete, setEventToDelete] = useState<number | null>(null)
  const [alert, setAlert] = useState<{type: 'success' | 'error', message: string} | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    start_date: "",
    end_date: "",
    location: "",
    event_type: ""
  })

  // Fonction pour afficher une alerte
  const showAlert = (type: 'success' | 'error', message: string) => {
    setAlert({ type, message })
    // Masquer l'alerte après 5 secondes
    setTimeout(() => {
      setAlert(null)
    }, 5000)
  }

  // API base URL

  // Fetch events from API
  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_BASE_URL}/events`)
      if (!response.ok) {
        throw new Error('Failed to fetch events')
      }
      const data = await response.json()
      setEvents(data)
    } catch (error) {
      console.error('Error fetching events:', error)
      showAlert('error', 'Failed to load events. Please check if the backend is running.')
    } finally {
      setLoading(false)
    }
  }, [API_BASE_URL])

  // Load events on component mount
  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  // Filter events by search
  const filteredEvents = events.filter(event =>
    event.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (event.event_type && event.event_type.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (event.location && event.location.toLowerCase().includes(searchTerm.toLowerCase()))
  )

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

  // Function to format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return '-'
    return new Date(dateString).toLocaleDateString()
  }

  // Function to format datetime for input
  const formatDateTimeForInput = (dateString: string) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toISOString().slice(0, 16) // Format: YYYY-MM-DDTHH:MM
  }

  // Export events to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'Name', 'Description', 'Start Date', 'End Date', 'Location', 'Event Type']
    const csvData = [
      headers.join(','),
      ...filteredEvents.map(event => [
        event.id,
        `"${event.name}"`,
        `"${event.description || ''}"`,
        event.start_date ? new Date(event.start_date).toLocaleDateString() : '-',
        event.end_date ? new Date(event.end_date).toLocaleDateString() : '-',
        `"${event.location || ''}"`,
        `"${event.event_type || ''}"`
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `events_export_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Simple HTML-based PDF export: open printable view in new window so users can Save as PDF

  const exportToPDF = async () => {
    try {
      // Create PDF directly without html2canvas for better compatibility
      const pdf = new jsPDF('p', 'mm', 'a4');

      // Add header
      pdf.setFontSize(20);
      pdf.setTextColor(107, 44, 145); // #6B2C91
      pdf.text('Events Export', 20, 30);

      // Add generation info
      pdf.setFontSize(10);
      pdf.setTextColor(102, 102, 102);
      const generatedAt = new Date().toLocaleString();
      pdf.text(`Generated: ${generatedAt}`, 20, 40);
      pdf.text(`Total: ${filteredEvents.length} items`, 20, 45);

      // Table headers
      let yPosition = 55;
      pdf.setFontSize(8);
      pdf.setTextColor(0, 0, 0);

      // Header background
      pdf.setFillColor(244, 231, 255); // #F4E7FF
      pdf.rect(20, yPosition - 5, 170, 8, 'F');

      // Headers
      pdf.text('ID', 22, yPosition);
      pdf.text('Name', 35, yPosition);
      pdf.text('Start Date', 80, yPosition);
      pdf.text('End Date', 110, yPosition);
      pdf.text('Location', 140, yPosition);
      pdf.text('Type', 170, yPosition);

      yPosition += 10;

      // Add events data
      filteredEvents.forEach((e, index) => {
        if (yPosition > 270) { // New page if needed
          pdf.addPage();
          yPosition = 20;

          // Repeat headers on new page
          pdf.setFillColor(244, 231, 255);
          pdf.rect(20, yPosition - 5, 170, 8, 'F');
          pdf.text('ID', 22, yPosition);
          pdf.text('Name', 35, yPosition);
          pdf.text('Start Date', 80, yPosition);
          pdf.text('End Date', 110, yPosition);
          pdf.text('Location', 140, yPosition);
          pdf.text('Type', 170, yPosition);
          yPosition += 10;
        }

        // Alternate row colors
        if (index % 2 === 0) {
          pdf.setFillColor(249, 249, 249);
          pdf.rect(20, yPosition - 5, 170, 8, 'F');
        }

        // Data
        pdf.text(String(e.id), 22, yPosition);
        pdf.text((e.name || '').slice(0, 25) + (e.name && e.name.length > 25 ? '...' : ''), 35, yPosition);
        pdf.text(e.start_date ? new Date(e.start_date).toLocaleDateString() : '-', 80, yPosition);
        pdf.text(e.end_date ? new Date(e.end_date).toLocaleDateString() : '-', 110, yPosition);
        pdf.text((e.location || '').slice(0, 15), 140, yPosition);
        pdf.text((e.event_type || '').slice(0, 10), 170, yPosition);

        yPosition += 8;
      });

      // Footer
      const pageCount = pdf.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setTextColor(102, 102, 102);
        pdf.text(`Page ${i} of ${pageCount} - Generated on ${generatedAt}`, 20, 287);
      }

      // Download the PDF
      const filename = `events_export_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(filename);

    } catch (error) {
      console.error('Error generating PDF:', error);
      showAlert('error', 'Une erreur est survenue lors de la génération du PDF. Veuillez réessayer.');
    }
  }

  // Open form to create a new event
  const openCreateForm = () => {
    setAlert(null)
    setEditingEvent(null)
    setFormData({
      name: "",
      description: "",
      start_date: "",
      end_date: "",
      location: "",
      event_type: ""
    })
    setIsDialogOpen(true)
  }

  // Open form to edit an event
  const openEditForm = (event: Event) => {
    setAlert(null)
    setEditingEvent(event)
    setFormData({
      name: event.name,
      description: event.description || "",
      start_date: formatDateTimeForInput(event.start_date),
      end_date: formatDateTimeForInput(event.end_date),
      location: event.location || "",
      event_type: event.event_type || ""
    })
    setIsDialogOpen(true)
  }

  // Save event (create or edit)
  const saveEvent = async () => {
    if (!formData.name) {
      showAlert('error', "Please fill in the event name")
      return
    }

    try {
      if (editingEvent) {
        // Update existing event
        const response = await fetch(`${API_BASE_URL}/events/${editingEvent.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name,
            description: formData.description,
            start_date: formData.start_date || null,
            end_date: formData.end_date || null,
            location: formData.location,
            event_type: formData.event_type
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to update event')
        }
      } else {
        // Create new event
        const response = await fetch(`${API_BASE_URL}/events`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name,
            description: formData.description,
            start_date: formData.start_date || null,
            end_date: formData.end_date || null,
            location: formData.location,
            event_type: formData.event_type,
            is_published: true,
            current_participants: 0,
            registration_required: false
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to create event')
        }
      }

      // Refresh the events list
      await fetchEvents()
      setIsDialogOpen(false)
      setEditingEvent(null)
      showAlert('success', editingEvent ? 'Event updated successfully !' : 'Event created successfully !')
    } catch (error) {
      console.error('Error saving event:', error)
      showAlert('error', 'Failed to save event: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  // Delete an event
  const openDeleteDialog = (id: number) => {
    setAlert(null)
    setEventToDelete(id)
    setIsDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (eventToDelete) {
      try {
        // Delete event via API
        const response = await fetch(`${API_BASE_URL}/events/${eventToDelete}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          throw new Error('Failed to delete event')
        }

        // Refresh the events list
        await fetchEvents()
        setIsDeleteDialogOpen(false)
        setEventToDelete(null)
        showAlert('success', 'Event deleted successfully !')
      } catch (error) {
        console.error('Error deleting event:', error)
        showAlert('error', 'Failed to delete event: ' + (error instanceof Error ? error.message : 'Unknown error'))
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* Affichage de l'alerte */}
      {alert && (
        <Alert
          variant={alert.type === 'success' ? 'default' : 'destructive'}
          className="mb-4 border-2"
          style={{
            borderColor: alert.type === 'success' ? '#C174F2' : '#F18585',
            backgroundColor: alert.type === 'success' ? '#EED5FB' : '#F6AEAE',
          }}
        >
          {alert.type === 'success' ? (
            <CheckCircle className="h-4 w-4" style={{ color: '#4A1D3E' }} />
          ) : (
            <XCircle className="h-4 w-4" style={{ color: '#4A1D3E' }} />
          )}
          <AlertTitle style={{ color: '#4A1D3E', fontWeight: '600' }}>
            {alert.type === 'success' ? 'Success' : 'Error'}
          </AlertTitle>
          <AlertDescription style={{ color: '#4A1D3E' }}>
            {alert.message}
          </AlertDescription>
        </Alert>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--custom-purple-6)]">
            Events Management
          </h1>
          <p className="text-muted-foreground mt-2" style={{ color: '#6B2C91' }}>
            Manage events, conferences, and meetups
          </p>
        </div>
          <div className="flex space-x-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="font-medium"
                style={{
                  borderColor: '#C174F2',
                  color: '#C174F2',
                  backgroundColor: 'transparent',
                }}
                onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                  e.currentTarget.style.backgroundColor = '#C174F2'
                  e.currentTarget.style.color = 'white'
                  e.currentTarget.style.cursor = 'pointer'
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                  e.currentTarget.style.backgroundColor = 'transparent'
                  e.currentTarget.style.color = '#C174F2'
                }}
              >
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-44">
              <DropdownMenuItem onClick={() => exportToCSV()}>Export CSV</DropdownMenuItem>
              <DropdownMenuItem onClick={async () => await exportToPDF()}>Export PDF</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            onClick={openCreateForm}
            className="font-medium"
            borderRadius="md"
            style={{
              backgroundColor: '#C174F2',
              borderColor: '#C174F2',
              color: 'white',
            }}
            onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
              e.currentTarget.style.backgroundColor = '#CB90F1'
              e.currentTarget.style.cursor = 'pointer'
            }}
            onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
              e.currentTarget.style.backgroundColor = '#C174F2'
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            New Event
          </Button>
        </div>
      </div>

      <Card style={{ backgroundColor: 'white', borderColor: 'rgba(0, 0, 0, 0.15)' }}>
        <CardHeader>
          <CardTitle style={{ color: 'black' }}>Events List</CardTitle>
          <CardDescription style={{ color: '#6B2C91' }}>
            {filteredEvents.length} event(s) displayed
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search bar */}
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4" style={{ color: 'rgba(0, 0, 0, 0.5)' }} />
              <Input
                placeholder="Search events..."
                className="pl-8"
                style={{
                  backgroundColor: 'white',
                  borderColor: 'rgba(0, 0, 0, 0.15)',
                  color: '#4A1D3E'
                }}
                value={searchTerm}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Events table */}
          <Table>
            <TableHeader>
              <TableRow style={{ borderBottomColor: '#E4BEF8' }}>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Event</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Type</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Location</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Start Date</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>End Date</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Image</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Description</TableHead>
                <TableHead className="text-right" style={{ color: '#6B2C91', fontWeight: '600' }}>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                // Skeletons pendant le chargement
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Skeleton className="h-4 w-4 rounded-full" />
                        <Skeleton className="h-4 w-32" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-16 rounded-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-20" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-10 w-10 rounded-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-40" />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Skeleton className="h-8 w-8 rounded-md" />
                        <Skeleton className="h-8 w-8 rounded-md" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                filteredEvents.map((event) => (
                  <TableRow
                    key={event.id}
                    style={{ borderBottomColor: '#EED5FB' }}
                    className="hover:bg-opacity-50 cursor-pointer"
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#EED5FB'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                    onClick={() => router.push(`/public/events/${event.id}`)}
                  >
                    <TableCell className="font-medium">
                      <div className="max-w-xs">
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4" style={{ color: '#C174F2' }} />
                          <span style={{ color: '#4A1D3E' }} className="truncate">
                            {event.name}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge style={getEventTypeBadgeStyle(event.event_type)}>
                        {event.event_type || "General"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1" style={{ color: '#4A1D3E' }}>
                        <MapPin className="h-3 w-3" />
                        <span>{event.location || "-"}</span>
                      </div>
                    </TableCell>
                    <TableCell style={{ color: '#6B2C91' }}>
                      {formatDate(event.start_date)}
                    </TableCell>
                    <TableCell style={{ color: '#6B2C91' }}>
                      {formatDate(event.end_date)}
                    </TableCell>
                    <TableCell>
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={`${API_BASE_URL}/events/${event.id}/image`} alt={event.name} />
                        <AvatarFallback>EV</AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="max-w-xs truncate" style={{ color: '#6B2C91' }}>
                      {event.description || "No description"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="default"
                          onClick={(e) => {
                            e.stopPropagation()
                            openEditForm(event)
                          }}
                          style={{
                            borderColor: '#D5A8F2',
                            color: '#C174F2',
                            backgroundColor: 'transparent'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#D5A8F2'
                            e.currentTarget.style.color = 'white'
                            e.currentTarget.style.cursor = 'pointer'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent'
                            e.currentTarget.style.color = '#C174F2'
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="default"
                          onClick={(e) => {
                            e.stopPropagation()
                            openDeleteDialog(event.id)
                          }}
                          style={{
                            borderColor: '#F18585',
                            color: '#F18585',
                            backgroundColor: 'transparent'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#F18585'
                            e.currentTarget.style.color = 'white'
                            e.currentTarget.style.cursor = 'pointer'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent'
                            e.currentTarget.style.color = '#F18585'
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

        </CardContent>
      </Card>

      {/* Dialog pour créer/éditer un événement */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent
          className="sm:max-w-[525px]"
          style={{
            backgroundColor: 'white',
            borderColor: '#E4BEF8'
          }}
        >
          <DialogHeader>
            <DialogTitle style={{ color: '#C174F2' }}>
              {editingEvent ? "Edit Event" : "Create New Event"}
            </DialogTitle>
            <DialogDescription style={{ color: '#6B2C91' }}>
              {editingEvent
                ? "Modify the event information below."
                : "Fill in the information to create a new event."
              }
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Name *
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, name: e.target.value })}
                className="col-span-3"
                placeholder="Event name"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="event_type" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Type
              </Label>
              <Select
                value={formData.event_type}
                onValueChange={(value: string) =>
                  setFormData({ ...formData, event_type: value })
                }
              >
                <SelectTrigger
                  className="col-span-3"
                  style={{
                    backgroundColor: 'white',
                    borderColor: '#E4BEF8',
                    color: '#4A1D3E'
                  }}
                >
                  <SelectValue placeholder="Select event type" />
                </SelectTrigger>
                <SelectContent style={{ backgroundColor: 'white', borderColor: '#E4BEF8' }}>
                  <SelectItem value="conference" style={{ color: '#4A1D3E' }}>Conference</SelectItem>
                  <SelectItem value="workshop" style={{ color: '#4A1D3E' }}>Workshop</SelectItem>
                  <SelectItem value="networking" style={{ color: '#4A1D3E' }}>Networking</SelectItem>
                  <SelectItem value="seminar" style={{ color: '#4A1D3E' }}>Seminar</SelectItem>
                  <SelectItem value="training" style={{ color: '#4A1D3E' }}>Training</SelectItem>
                  <SelectItem value="meetup" style={{ color: '#4A1D3E' }}>Meetup</SelectItem>
                  <SelectItem value="competition" style={{ color: '#4A1D3E' }}>Competition</SelectItem>
                  <SelectItem value="hackathon" style={{ color: '#4A1D3E' }}>Hackathon</SelectItem>
                  <SelectItem value="demo day" style={{ color: '#4A1D3E' }}>Demo Day</SelectItem>
                  <SelectItem value="pitch" style={{ color: '#4A1D3E' }}>Pitch Event</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="location" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Location
              </Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, location: e.target.value })}
                className="col-span-3"
                placeholder="e.g. Paris, France or Online"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="start_date" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Start Date
              </Label>
              <Input
                id="start_date"
                type="datetime-local"
                value={formData.start_date}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, start_date: e.target.value })}
                className="col-span-3"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="end_date" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                End Date
              </Label>
              <Input
                id="end_date"
                type="datetime-local"
                value={formData.end_date}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, end_date: e.target.value })}
                className="col-span-3"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="description" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Description
              </Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, description: e.target.value })}
                className="col-span-3"
                placeholder="Event description"
                rows={4}
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="submit"
              onClick={saveEvent}
              style={{
                backgroundColor: '#C174F2',
                borderColor: '#C174F2',
                color: 'white'
              }}
              onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                e.currentTarget.style.backgroundColor = '#CB90F1'
                e.currentTarget.style.cursor = 'pointer'
              }}
              onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                e.currentTarget.style.backgroundColor = '#C174F2'
              }}
            >
              {editingEvent ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog for Delete */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent
          style={{
            backgroundColor: 'white',
            borderColor: '#E4BEF8'
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle style={{ color: '#C174F2' }}>
              Confirm Deletion
            </AlertDialogTitle>
            <AlertDialogDescription style={{ color: '#6B2C91' }}>
              Are you sure you want to delete this event? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              style={{
                borderColor: '#E4BEF8',
                color: '#6B2C91',
                backgroundColor: 'transparent'
              }}
              onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                e.currentTarget.style.backgroundColor = '#EED5FB'
              }}
              onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                e.currentTarget.style.backgroundColor = 'transparent'
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              style={{
                backgroundColor: '#F18585',
                borderColor: '#F18585',
                color: 'white'
              }}
              onMouseEnter={(e: React.MouseEvent<HTMLButtonElement>) => {
                e.currentTarget.style.backgroundColor = '#E07070'
              }}
              onMouseLeave={(e: React.MouseEvent<HTMLButtonElement>) => {
                e.currentTarget.style.backgroundColor = '#F18585'
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
