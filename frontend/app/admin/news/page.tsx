"use client"

import { useState, useEffect, useCallback } from "react"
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

// Types pour les news basés sur votre modèle News
interface News {
  id: number
  title: string
  description: string
  news_date: string
  location: string
  category: string
  is_published: boolean
  view_count: number
  created_at: string
}

export default function AdminNewsPage() {
  const [news, setNews] = useState<News[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingNews, setEditingNews] = useState<News | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [newsToDelete, setNewsToDelete] = useState<number | null>(null)
  const [alert, setAlert] = useState<{type: 'success' | 'error', message: string} | null>(null)
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    news_date: "",
    location: "",
    category: "",
    is_published: true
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

  // Fetch news from API
  const fetchNews = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_BASE_URL}/news`)
      if (!response.ok) {
        throw new Error('Failed to fetch news')
      }
      const data = await response.json()
      setNews(data)
    } catch (error) {
      console.error('Error fetching news:', error)
      showAlert('error', 'Failed to load news. Please check if the backend is running.')
    } finally {
      setLoading(false)
    }
  }, [API_BASE_URL])

  // Load news on component mount
  useEffect(() => {
    fetchNews()
  }, [fetchNews])

  // Filter news by search
  const filteredNews = news.filter(item =>
    item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.category && item.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (item.location && item.location.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  // Function to get category badge color according to your palette
  const getCategoryBadgeStyle = (category: string) => {
    if (!category) return { backgroundColor: '#EED5FB', color: '#4A1D3E' }

    switch (category.toLowerCase()) {
      case "startup":
      case "startups":
        return { backgroundColor: '#C174F2', color: 'white' }
      case "investor":
      case "investors":
        return { backgroundColor: '#CB90F1', color: 'white' }
      case "event":
      case "events":
        return { backgroundColor: '#F6AEAE', color: 'white' }
      case "announcement":
      case "announcements":
        return { backgroundColor: '#F18585', color: 'white' }
      default:
        return { backgroundColor: '#EED5FB', color: '#4A1D3E' }
    }
  }

  // Export news to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'Title', 'Description', 'News Date', 'Location', 'Category', 'Published', 'View Count', 'Created Date']
    const csvData = [
      headers.join(','),
      ...filteredNews.map(newsItem => [
        newsItem.id,
        `"${newsItem.title}"`,
        `"${newsItem.description || ''}"`,
        newsItem.news_date ? new Date(newsItem.news_date).toLocaleDateString() : '-',
        `"${newsItem.location || ''}"`,
        `"${newsItem.category || ''}"`,
        newsItem.is_published ? 'Published' : 'Draft',
        newsItem.view_count || 0,
        newsItem.created_at ? new Date(newsItem.created_at).toLocaleDateString() : '-'
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `news_export_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const exportToPDF = () => {
    const headers = ['ID', 'Title', 'Description', 'News Date', 'Location', 'Category', 'Published', 'View Count', 'Created Date']
    const rows = filteredNews.map(n => `<tr><td>${n.id}</td><td>${n.title}</td><td>${(n.description||'').slice(0,200)}</td><td>${n.news_date ? new Date(n.news_date).toLocaleDateString() : '-'}</td><td>${n.location || ''}</td><td>${n.category || ''}</td><td>${n.is_published ? 'Published' : 'Draft'}</td><td>${n.view_count||0}</td><td>${n.created_at ? new Date(n.created_at).toLocaleDateString() : '-'}</td></tr>`).join('')
    const html = `<!doctype html><html><head><meta charset="utf-8"/></head><body><h1>News Export</h1><table border="1"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></body></html>`
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(html)
    win.document.close()
    setTimeout(()=>{ try { win.print() } catch(e){ console.error('Print failed:', e) } }, 500)
  }

  // Open form to create a new news
  const openCreateForm = () => {
    setAlert(null)
    setEditingNews(null)
    setFormData({
      title: "",
      description: "",
      news_date: "",
      location: "",
      category: "",
      is_published: true
    })
    setIsDialogOpen(true)
  }

  // Open form to edit a news
  const openEditForm = (newsItem: News) => {
    setAlert(null)
    setEditingNews(newsItem)
    setFormData({
      title: newsItem.title,
      description: newsItem.description || "",
      news_date: newsItem.news_date || "",
      location: newsItem.location || "",
      category: newsItem.category || "",
      is_published: newsItem.is_published
    })
    setIsDialogOpen(true)
  }

  // Save news (create or edit)
  const saveNews = async () => {
    if (!formData.title) {
      showAlert('error', "Please fill in the title")
      return
    }

    try {
      if (editingNews) {
        // Update existing news
        const response = await fetch(`${API_BASE_URL}/news/${editingNews.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: formData.title,
            description: formData.description,
            news_date: formData.news_date || null,
            location: formData.location,
            category: formData.category,
            is_published: formData.is_published
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to update news')
        }
      } else {
        // Create new news
        const response = await fetch(`${API_BASE_URL}/news`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: formData.title,
            description: formData.description,
            news_date: formData.news_date || null,
            location: formData.location,
            category: formData.category,
            is_published: formData.is_published,
            view_count: 0
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to create news')
        }
      }

      // Refresh the news list
      await fetchNews()
      setIsDialogOpen(false)
      setEditingNews(null)
      showAlert('success', editingNews ? 'News updated successfully !' : 'News created successfully !')
    } catch (error) {
      console.error('Error saving news:', error)
      showAlert('error', 'Failed to save news: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  // Delete a news
  const openDeleteDialog = (id: number) => {
    setAlert(null)
    setNewsToDelete(id)
    setIsDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (newsToDelete) {
      try {
        // Delete news via API
        const response = await fetch(`${API_BASE_URL}/news/${newsToDelete}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          throw new Error('Failed to delete news')
        }

        // Refresh the news list
        await fetchNews()
        setIsDeleteDialogOpen(false)
        setNewsToDelete(null)
        showAlert('success', 'News deleted successfully !')
      } catch (error) {
        console.error('Error deleting news:', error)
        showAlert('error', 'Failed to delete news: ' + (error instanceof Error ? error.message : 'Unknown error'))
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
            News Management
          </h1>
          <p className="text-muted-foreground mt-2" style={{ color: '#6B2C91' }}>
            Manage news articles and announcements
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
            New News
          </Button>
        </div>
      </div>

      <Card style={{ backgroundColor: 'white', borderColor: 'rgba(0, 0, 0, 0.15)' }}>
        <CardHeader>
          <CardTitle style={{ color: 'black' }}>News List</CardTitle>
          <CardDescription style={{ color: '#6B2C91' }}>
            {filteredNews.length} news article(s) displayed
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search bar */}
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4" style={{ color: 'rgba(0, 0, 0, 0.5)' }} />
              <Input
                placeholder="Search news..."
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

          {/* News table */}
          <Table>
            <TableHeader>
              <TableRow style={{ borderBottomColor: '#E4BEF8' }}>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Title</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Category</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Location</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>News Date</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Status</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Views</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Created</TableHead>
                <TableHead className="text-right" style={{ color: '#6B2C91', fontWeight: '600' }}>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                // Skeleton rows
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><div className="h-4 w-32 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-24 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-20 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-24 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-16 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-12 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-4 w-28 bg-gray-200 animate-pulse rounded"></div></TableCell>
                    <TableCell><div className="h-8 w-20 bg-gray-200 animate-pulse rounded ml-auto"></div></TableCell>
                  </TableRow>
                ))
              ) : (
                filteredNews.map((newsItem) => (
                  <TableRow
                    key={newsItem.id}
                    style={{ borderBottomColor: '#EED5FB' }}
                    className="hover:bg-opacity-50"
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#EED5FB'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                  >
                    <TableCell className="font-medium">
                      <div className="max-w-xs">
                        <span style={{ color: '#4A1D3E' }} className="truncate block">
                          {newsItem.title}
                        </span>
                        {newsItem.description && (
                          <span style={{ color: '#6B2C91' }} className="text-sm truncate block">
                            {newsItem.description.substring(0, 50)}...
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge style={getCategoryBadgeStyle(newsItem.category)}>
                        {newsItem.category || "Uncategorized"}
                      </Badge>
                    </TableCell>
                    <TableCell style={{ color: '#4A1D3E' }}>{newsItem.location || "-"}</TableCell>
                    <TableCell style={{ color: '#6B2C91' }}>
                      {newsItem.news_date ? new Date(newsItem.news_date).toLocaleDateString() : '-'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        style={{
                          backgroundColor: newsItem.is_published ? '#4CAF50' : '#F44336',
                          color: 'white'
                        }}
                      >
                        {newsItem.is_published ? 'Published' : 'Draft'}
                      </Badge>
                    </TableCell>
                    <TableCell style={{ color: '#6B2C91' }}>
                      <div className="flex items-center space-x-1">
                        <Eye className="h-3 w-3" />
                        <span>{newsItem.view_count || 0}</span>
                      </div>
                    </TableCell>
                    <TableCell style={{ color: '#6B2C91' }}>
                      {newsItem.created_at ? new Date(newsItem.created_at).toLocaleDateString() : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="default"
                          onClick={() => openEditForm(newsItem)}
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
                          onClick={() => openDeleteDialog(newsItem.id)}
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

      {/* Dialog pour créer/éditer une news */}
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
              {editingNews ? "Edit News" : "Create New News"}
            </DialogTitle>
            <DialogDescription style={{ color: '#6B2C91' }}>
              {editingNews
                ? "Modify the news information below."
                : "Fill in the information to create a new news article."
              }
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="title" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Title *
              </Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, title: e.target.value })}
                className="col-span-3"
                placeholder="News title"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="category" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Category
              </Label>
              <Select
                value={formData.category}
                onValueChange={(value: string) =>
                  setFormData({ ...formData, category: value })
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
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent style={{ backgroundColor: 'white', borderColor: '#E4BEF8' }}>
                  <SelectItem value="startup" style={{ color: '#4A1D3E' }}>Startup</SelectItem>
                  <SelectItem value="investor" style={{ color: '#4A1D3E' }}>Investor</SelectItem>
                  <SelectItem value="event" style={{ color: '#4A1D3E' }}>Event</SelectItem>
                  <SelectItem value="announcement" style={{ color: '#4A1D3E' }}>Announcement</SelectItem>
                  <SelectItem value="partnership" style={{ color: '#4A1D3E' }}>Partnership</SelectItem>
                  <SelectItem value="funding" style={{ color: '#4A1D3E' }}>Funding</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="news_date" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                News Date
              </Label>
              <Input
                id="news_date"
                type="date"
                value={formData.news_date}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, news_date: e.target.value })}
                className="col-span-3"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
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
                placeholder="e.g. Paris, France"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="is_published" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Status
              </Label>
              <Select
                value={formData.is_published ? "published" : "draft"}
                onValueChange={(value: string) =>
                  setFormData({ ...formData, is_published: value === "published" })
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
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent style={{ backgroundColor: 'white', borderColor: '#E4BEF8' }}>
                  <SelectItem value="published" style={{ color: '#4A1D3E' }}>Published</SelectItem>
                  <SelectItem value="draft" style={{ color: '#4A1D3E' }}>Draft</SelectItem>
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
                placeholder="News description or content"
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
              onClick={saveNews}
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
              {editingNews ? "Save" : "Create"}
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
              Are you sure you want to delete this news article? This action cannot be undone.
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
