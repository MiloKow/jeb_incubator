"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Plus, Edit, Trash2, Search, Eye, CheckCircle, XCircle } from "lucide-react"
import { API_BASE_URL } from "@/lib/config"
import ExportDropdown from '@/components/export-dropdown'

// Types pour le projet basés sur la table startups
interface Project {
  id: number
  name: string
  email: string
  description: string
  sector: string
  maturity: string
  project_status: string
  is_featured: boolean
  created_at: string
}

export default function AdminProjectPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [projectToDelete, setProjectToDelete] = useState<number | null>(null)
  const [alert, setAlert] = useState<{type: 'success' | 'error', message: string} | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    description: "",
    sector: "",
    maturity: "",
    project_status: "Planning"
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

  // Navigate to project detail page
  const viewProject = (projectId: number) => {
    router.push(`/public/projects/${projectId}`)
  }

  // Fetch projects from API (using startups endpoint)
  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_BASE_URL}/startups`)
      if (!response.ok) {
        throw new Error('Failed to fetch projects')
      }
      const data = await response.json()
      setProjects(data)
    } catch (error) {
      console.error('Error fetching projects:', error)
      showAlert('error', 'Failed to load projects. Please check if the backend is running.')
    } finally {
      setLoading(false)
    }
  }, [API_BASE_URL])

  // Load projects on component mount
  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  // Filter projects by search
  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (project.project_status && project.project_status.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (project.sector && project.sector.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  // Function to get status badge color according to your palette
  const getStatusBadgeStyle = (status: string) => {
    if (!status) return { backgroundColor: '#EED5FB', color: '#4A1D3E' }

    switch (status.toLowerCase()) {
      case "completed":
      case "launched":
        return { backgroundColor: '#C174F2', color: 'white' } // Violet vibrant
      case "in progress":
      case "development":
        return { backgroundColor: '#CB90F1', color: 'white' } // Medium violet
      case "planning":
      case "idea":
        return { backgroundColor: '#F6AEAE', color: 'white' } // Pastel pink
      case "on hold":
      case "paused":
        return { backgroundColor: '#F18585', color: 'white' } // Coral pink
      default:
        return { backgroundColor: '#EED5FB', color: '#4A1D3E' } // Very light lavender
    }
  }

  // Export projects to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'Name', 'Email', 'Description', 'Sector', 'Maturity', 'Status', 'Featured', 'Created Date']
    const csvData = [
      headers.join(','),
      ...filteredProjects.map(project => [
        project.id,
        `"${project.name}"`,
        `"${project.email}"`,
        `"${project.description || ''}"`,
        `"${project.sector || ''}"`,
        `"${project.maturity || ''}"`,
        `"${project.project_status || ''}"`,
        project.is_featured ? 'Featured' : 'Not Featured',
        project.created_at ? new Date(project.created_at).toLocaleDateString() : '-'
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `projects_export_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const exportToPDF = () => {
    // Simple fallback: reuse same printable HTML approach as other pages
    const headers = ['ID', 'Name', 'Email', 'Description', 'Sector', 'Maturity', 'Status', 'Featured', 'Created Date']
    const rows = filteredProjects.map(p => (
      `<tr>` +
      `<td>${p.id}</td>` +
      `<td>${p.name}</td>` +
      `<td>${p.email}</td>` +
      `<td>${(p.description||'').slice(0,200)}</td>` +
      `<td>${p.sector || ''}</td>` +
      `<td>${p.maturity || ''}</td>` +
      `<td>${p.project_status || ''}</td>` +
      `<td>${p.is_featured ? 'Yes' : 'No'}</td>` +
      `<td>${p.created_at ? new Date(p.created_at).toLocaleDateString() : '-'}</td>` +
      `</tr>`
    )).join('')
    const html = `<!doctype html><html><head><meta charset="utf-8"/><title>Projects Export</title></head><body><h1>Projects Export</h1><table border="1"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></body></html>`
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(html)
    win.document.close()
    setTimeout(()=>{ try { win.print() } catch(e){ console.error('Print failed:', e) } }, 500)
  }

  // Open form to create a new project
  const openCreateForm = () => {
    setEditingProject(null)
    setFormData({
      name: "",
      email: "",
      description: "",
      sector: "",
      maturity: "",
      project_status: "Planning"
    })
    setIsDialogOpen(true)
  }

  // Open form to edit a project
  const openEditForm = (project: Project) => {
    setEditingProject(project)
    setFormData({
      name: project.name,
      email: project.email,
      description: project.description || "",
      sector: project.sector || "",
      maturity: project.maturity || "",
      project_status: project.project_status || "Planning"
    })
    setIsDialogOpen(true)
  }

  // Validate form fields
  const validateForm = () => {
    if (!formData.name.trim()) {
      showAlert('error', 'Project name is required')
      return false
    }
    if (!formData.email.trim()) {
      showAlert('error', 'Email is required')
      return false
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.email)) {
      showAlert('error', 'Please enter a valid email address')
      return false
    }
    return true
  }

  // Save project (create or edit)
  const saveProject = async () => {
    if (!validateForm()) {
      return
    }

    try {
      if (editingProject) {
        // Update existing project/startup
        const response = await fetch(`${API_BASE_URL}/startups/${editingProject.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            description: formData.description,
            sector: formData.sector,
            maturity: formData.maturity,
            project_status: formData.project_status
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to update project')
        }
      } else {
        // Create new project/startup
        const response = await fetch(`${API_BASE_URL}/startups`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            description: formData.description,
            sector: formData.sector,
            maturity: formData.maturity,
            project_status: formData.project_status,
            is_featured: false
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to create project')
        }
      }

      // Refresh the projects list
      await fetchProjects()
      setIsDialogOpen(false)
      setEditingProject(null)
      showAlert('success', editingProject ? 'Project updated successfully !' : 'Project created successfully !')
    } catch (error) {
      console.error('Error saving project:', error)
      showAlert('error', 'Failed to save project: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  // Delete a project
  const openDeleteDialog = (id: number) => {
    setProjectToDelete(id)
    setIsDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (projectToDelete) {
      try {
        // Delete project/startup via API
        const response = await fetch(`${API_BASE_URL}/startups/${projectToDelete}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          throw new Error('Failed to delete project')
        }

        // Refresh the projects list
        await fetchProjects()
        setIsDeleteDialogOpen(false)
        setProjectToDelete(null)
        showAlert('success', 'Project deleted successfully !')
      } catch (error) {
        console.error('Error deleting project:', error)
        showAlert('error', 'Failed to delete project: ' + (error instanceof Error ? error.message : 'Unknown error'))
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
            Project Management
          </h1>
          <p className="text-muted-foreground mt-2" style={{ color: '#6B2C91' }}>
            Manage your projects and track their progress
          </p>
        </div>
          <div className="flex space-x-2">
            <ExportDropdown onExportCSV={exportToCSV} onExportPDF={exportToPDF} />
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
            New Project
          </Button>
        </div>
      </div>

      <Card style={{ backgroundColor: 'white', borderColor: 'rgba(0, 0, 0, 0.15)' }}>
        <CardHeader>
          <CardTitle style={{ color: 'black' }}>Projects List</CardTitle>
          <CardDescription style={{ color: '#6B2C91' }}>
            {filteredProjects.length} project(s) displayed
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Barre de recherche */}
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4" style={{ color: 'rgba(0, 0, 0, 0.5)' }} />
              <Input
                placeholder="Search projects..."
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

          {/* Table des projets */}
          <Table>
            <TableHeader>
              <TableRow style={{ borderBottomColor: '#E4BEF8' }}>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Name</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Email</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Status</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Sector</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Maturity</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Created</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Description</TableHead>
                <TableHead className="text-right" style={{ color: '#6B2C91', fontWeight: '600' }}>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                // Skeleton rows
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><div className="h-4 w-28 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-40 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-20 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-24 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-20 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-24 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-8 w-20 bg-gray-200 animate-pulse rounded ml-auto"></div></TableCell>
                  </TableRow>
                ))
              ) : (
                filteredProjects.map((project) => (
                  <TableRow
                    key={project.id}
                    style={{ borderBottomColor: '#EED5FB' }}
                    className="hover:bg-opacity-50"
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#EED5FB'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                  >
                    <TableCell className="font-medium" style={{ color: '#4A1D3E' }}>
                      {project.name}
                    </TableCell>
                    <TableCell style={{ color: '#4A1D3E' }}>{project.email}</TableCell>
                    <TableCell>
                      <Badge style={getStatusBadgeStyle(project.project_status)}>
                        {project.project_status || "Not defined"}
                      </Badge>
                    </TableCell>
                    <TableCell style={{ color: '#4A1D3E' }}>{project.sector || "-"}</TableCell>
                    <TableCell style={{ color: '#4A1D3E' }}>{project.maturity || "-"}</TableCell>
                    <TableCell style={{ color: '#6B2C91' }}>
                      {project.created_at ? new Date(project.created_at).toLocaleDateString() : '-'}
                    </TableCell>
                    <TableCell className="max-w-xs truncate" style={{ color: '#6B2C91' }}>
                      {project.description || "No description"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="default"
                          onClick={() => viewProject(project.id)}
                          style={{
                            borderColor: '#CB90F1',
                            color: '#CB90F1',
                            backgroundColor: 'transparent'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#CB90F1'
                            e.currentTarget.style.color = 'white'
                            e.currentTarget.style.cursor = 'pointer'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent'
                            e.currentTarget.style.color = '#CB90F1'
                          }}
                          title="View Project Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="default"
                          onClick={() => openEditForm(project)}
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
                          onClick={() => openDeleteDialog(project.id)}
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

      {/* Dialog pour créer/éditer un projet */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent
          className="sm:max-w-[425px]"
          style={{
            backgroundColor: 'white',
            borderColor: '#E4BEF8'
          }}
        >
          <DialogHeader>
            <DialogTitle style={{ color: '#C174F2' }}>
              {editingProject ? "Edit Project" : "Create New Project"}
            </DialogTitle>
            <DialogDescription style={{ color: '#6B2C91' }}>
              {editingProject
                ? "Modify the project information below."
                : "Fill in the information to create a new project."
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
                placeholder="Project name"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="email" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Email *
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, email: e.target.value })}
                className="col-span-3"
                placeholder="Contact email"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="project_status" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Status
              </Label>
              <Select
                value={formData.project_status}
                onValueChange={(value: string) =>
                  setFormData({ ...formData, project_status: value })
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
                  <SelectValue placeholder="Select a status" />
                </SelectTrigger>
                <SelectContent style={{ backgroundColor: 'white', borderColor: '#E4BEF8' }}>
                  <SelectItem value="Planning" style={{ color: '#4A1D3E' }}>Planning</SelectItem>
                  <SelectItem value="In Progress" style={{ color: '#4A1D3E' }}>In Progress</SelectItem>
                  <SelectItem value="Development" style={{ color: '#4A1D3E' }}>Development</SelectItem>
                  <SelectItem value="Completed" style={{ color: '#4A1D3E' }}>Completed</SelectItem>
                  <SelectItem value="Launched" style={{ color: '#4A1D3E' }}>Launched</SelectItem>
                  <SelectItem value="On Hold" style={{ color: '#4A1D3E' }}>On Hold</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="sector" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Sector
              </Label>
              <Input
                id="sector"
                value={formData.sector}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, sector: e.target.value })}
                className="col-span-3"
                placeholder="e.g. Technology, Healthcare, Finance"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="maturity" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Maturity
              </Label>
              <Select
                value={formData.maturity}
                onValueChange={(value: string) =>
                  setFormData({ ...formData, maturity: value })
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
                  <SelectValue placeholder="Select maturity level" />
                </SelectTrigger>
                <SelectContent style={{ backgroundColor: 'white', borderColor: '#E4BEF8' }}>
                  <SelectItem value="Idea" style={{ color: '#4A1D3E' }}>Idea</SelectItem>
                  <SelectItem value="Prototype" style={{ color: '#4A1D3E' }}>Prototype</SelectItem>
                  <SelectItem value="MVP" style={{ color: '#4A1D3E' }}>MVP</SelectItem>
                  <SelectItem value="Growth" style={{ color: '#4A1D3E' }}>Growth</SelectItem>
                  <SelectItem value="Scale" style={{ color: '#4A1D3E' }}>Scale</SelectItem>
                </SelectContent>
              </Select>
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
                placeholder="Project description"
                rows={3}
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
              onClick={saveProject}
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
              {editingProject ? "Save" : "Create"}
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
              Are you sure you want to delete this project? This action cannot be undone.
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
