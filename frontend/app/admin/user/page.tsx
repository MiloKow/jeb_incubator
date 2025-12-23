"use client"

import { useState, useEffect, useCallback } from "react"
import jsPDF from 'jspdf';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Plus, Edit, Trash2, Search, User, CheckCircle, XCircle } from "lucide-react"
import { API_BASE_URL } from "@/lib/config"
import { Skeleton } from "@/components/ui/skeleton"
import ExportDropdown from '@/components/export-dropdown'


// Types for user data based on your backend API
interface User {
  id: number
  email: string
  name: string
  role: string
  is_active: boolean
  created_at: string
  profile_image: string | null
}

export default function AdminUserPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState<number | null>(null)
  const [alert, setAlert] = useState<{type: 'success' | 'error', message: string} | null>(null)
  const [formData, setFormData] = useState({
    email: "",
    name: "",
    role: "User"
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

  // Fetch users from API
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch(`${API_BASE_URL}/users`)
      if (!response.ok) {
        throw new Error('Failed to fetch users')
      }
      const data = await response.json()
      console.log('Fetched users:', data)
      setUsers(data)
    } catch (error) {
      console.error('Error fetching users:', error)
      showAlert('error', 'Failed to load users. Please check if the backend is running.')
    } finally {
      setLoading(false)
    }
  }, [API_BASE_URL])

  // Load users on component mount
  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Filter users by search
  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Function to get role badge color according to your palette
  const getRoleBadgeStyle = (role: string) => {
    switch (role.toLowerCase()) {
      case "admin":
        return { backgroundColor: '#C174F2', color: 'white' }
      case "founder":
        return { backgroundColor: '#CB90F1', color: 'white' }
      case "investor":
        return { backgroundColor: '#F6AEAE', color: 'white' }
      case "visitor":
      case "user":
        return { backgroundColor: '#F18585', color: 'white' }
      default:
        return { backgroundColor: '#EED5FB', color: '#4A1D3E' }
    }
  }

  // Function to get user avatar from profile_image data
  const getUserAvatarSrc = (user: User) => {
    if (user.profile_image) {
      if (user.profile_image.startsWith('data:image/')) {
        return user.profile_image
      }
      return `data:image/jpeg;base64,${user.profile_image}`
    }
    // fallback: backend endpoint
    return `${API_BASE_URL}/users/${user.id}/image`
  }

  // Open form to create a new user
  const openCreateForm = () => {
    setAlert(null)
    setEditingUser(null)
    setFormData({
      email: "",
      name: "",
      role: "visitor"
    })
    setIsDialogOpen(true)
  }

  // Open form to edit a user
  const openEditForm = (user: User) => {
    setAlert(null)
    setEditingUser(user)
    setFormData({
      email: user.email,
      name: user.name,
      role: user.role
    })
    setIsDialogOpen(true)
  }

  // Save user (create or edit)
  const saveUser = async () => {
    if (!formData.email || !formData.name) {
      showAlert('error', "Please fill in all required fields")
      return
    }

    try {
      if (editingUser) {
        // Update existing user
        const response = await fetch(`${API_BASE_URL}/users/${editingUser.id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: formData.email,
            name: formData.name,
            role: formData.role
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to update user')
        }
      } else {
        // Create new user
        const response = await fetch(`${API_BASE_URL}/users`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: formData.email,
            name: formData.name,
            role: formData.role,
            password_hash: "default_password_hash", // You might want to add a password field
            is_active: true
          }),
        })

        if (!response.ok) {
          throw new Error('Failed to create user')
        }
      }

      // Refresh the users list
      await fetchUsers()
      setIsDialogOpen(false)
      setEditingUser(null)
      showAlert('success', editingUser ? 'User updated successfully !' : 'User created successfully !')
    } catch (error) {
      console.error('Error saving user:', error)
      showAlert('error', 'Failed to save user: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  // Export users to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'Name', 'Email', 'Role', 'Status', 'Created Date']
    const csvData = [
      headers.join(','),
      ...filteredUsers.map(user => [
        user.id,
        `"${user.name}"`,
        `"${user.email}"`,
        `"${user.role}"`,
        user.is_active ? 'Active' : 'Inactive',
        user.created_at ? new Date(user.created_at).toLocaleDateString() : '-'
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `users_export_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Export users to PDF

  const exportToPDF = async () => {
    try {
      // Create PDF directly without html2canvas for better compatibility
      const pdf = new jsPDF('p', 'mm', 'a4');

      // Add header
      pdf.setFontSize(20);
      pdf.setTextColor(107, 44, 145); // #6B2C91
      pdf.text('Users Export', 20, 30);

      // Add generation info
      pdf.setFontSize(10);
      pdf.setTextColor(102, 102, 102);
      const generatedAt = new Date().toLocaleString();
      pdf.text(`Generated: ${generatedAt}`, 20, 40);
      pdf.text(`Total: ${filteredUsers.length} items`, 20, 45);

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
      pdf.text('Email', 70, yPosition);
      pdf.text('Role', 120, yPosition);
      pdf.text('Status', 150, yPosition);
      pdf.text('Created', 170, yPosition);

      yPosition += 10;

      // Add users data
      filteredUsers.forEach((u, index) => {
        if (yPosition > 270) { // New page if needed
          pdf.addPage();
          yPosition = 20;

          // Repeat headers on new page
          pdf.setFillColor(244, 231, 255);
          pdf.rect(20, yPosition - 5, 170, 8, 'F');
          pdf.text('ID', 22, yPosition);
          pdf.text('Name', 35, yPosition);
          pdf.text('Email', 70, yPosition);
          pdf.text('Role', 120, yPosition);
          pdf.text('Status', 150, yPosition);
          pdf.text('Created', 170, yPosition);
          yPosition += 10;
        }

        // Alternate row colors
        if (index % 2 === 0) {
          pdf.setFillColor(249, 249, 249);
          pdf.rect(20, yPosition - 5, 170, 8, 'F');
        }

        // Data
        pdf.text(String(u.id), 22, yPosition);
        pdf.text((u.name || '').slice(0, 20) + (u.name && u.name.length > 20 ? '...' : ''), 35, yPosition);
        pdf.text((u.email || '').slice(0, 25) + (u.email && u.email.length > 25 ? '...' : ''), 70, yPosition);
        pdf.text((u.role || '').slice(0, 15), 120, yPosition);
        pdf.text(u.is_active ? 'Active' : 'Inactive', 150, yPosition);
        pdf.text(u.created_at ? new Date(u.created_at).toLocaleDateString() : '-', 170, yPosition);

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
      const filename = `users_export_${new Date().toISOString().split('T')[0]}.pdf`;
      pdf.save(filename);

    } catch (error) {
      console.error('Error generating PDF:', error);
      window.alert('Une erreur est survenue lors de la génération du PDF. Veuillez réessayer.');
    }
  }

  // Delete a user
  const openDeleteDialog = (id: number) => {
    setAlert(null)
    setUserToDelete(id)
    setIsDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (userToDelete) {
      try {
        // Delete user via API
        const response = await fetch(`${API_BASE_URL}/users/${userToDelete}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          throw new Error('Failed to delete user')
        }

        // Refresh the users list
        await fetchUsers()
        setIsDeleteDialogOpen(false)
        setUserToDelete(null)
        showAlert('success', 'User deleted successfully !')
      } catch (error) {
        console.error('Error deleting user:', error)
        showAlert('error', 'Failed to delete user: ' + (error instanceof Error ? error.message : 'Unknown error'))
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
            User Management
          </h1>
          <p className="text-muted-foreground mt-2" style={{ color: '#6B2C91' }}>
            Manage users and their roles in the platform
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
            New User
          </Button>
        </div>
      </div>

      <Card style={{ backgroundColor: 'white', borderColor: 'rgba(0, 0, 0, 0.15)' }}>
        <CardHeader>
          <CardTitle style={{ color: 'black' }}>Users List</CardTitle>
          <CardDescription style={{ color: '#6B2C91' }}>
            {filteredUsers.length} user(s) displayed
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search bar */}
          <div className="flex items-center space-x-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4" style={{ color: 'rgba(0, 0, 0, 0.5)' }} />
              <Input
                placeholder="Search users..."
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

          {/* Users table */}
          <Table>
            <TableHeader>
              <TableRow style={{ borderBottomColor: '#E4BEF8' }}>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>User</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Email</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Role</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Status</TableHead>
                <TableHead style={{ color: '#6B2C91', fontWeight: '600' }}>Created</TableHead>
                <TableHead className="text-right" style={{ color: '#6B2C91', fontWeight: '600' }}>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                // Skeletons affichés pendant le chargement
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-4 w-24" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-40" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-16 rounded-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-6 w-20 rounded-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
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
                filteredUsers.map((user) => (
                  <TableRow
                    key={user.id}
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
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage
                            src={getUserAvatarSrc(user) || undefined}
                            alt={user.name}
                          />
                          <AvatarFallback style={{ backgroundColor: '#EED5FB', color: '#C174F2' }}>
                            <User className="h-4 w-4" />
                          </AvatarFallback>
                        </Avatar>
                        <span style={{ color: '#4A1D3E' }}>{user.name}</span>
                      </div>
                    </TableCell>
                    <TableCell style={{ color: '#4A1D3E' }}>{user.email}</TableCell>
                    <TableCell>
                      <Badge style={getRoleBadgeStyle(user.role)}>{user.role}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        style={{
                          backgroundColor: user.is_active ? '#4CAF50' : '#F44336',
                          color: 'white',
                        }}
                      >
                        {user.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                    <TableCell style={{ color: '#6B2C91' }}>
                      {user.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          variant="outline"
                          size="default"
                          onClick={() => openEditForm(user)}
                          style={{
                            borderColor: '#D5A8F2',
                            color: '#C174F2',
                            backgroundColor: 'transparent',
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
                          onClick={() => openDeleteDialog(user.id)}
                          style={{
                            borderColor: '#F18585',
                            color: '#F18585',
                            backgroundColor: 'transparent',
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

      {/* create/edit user */}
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
              {editingUser ? "Edit User" : "Create New User"}
            </DialogTitle>
            <DialogDescription style={{ color: '#6B2C91' }}>
              {editingUser
                ? "Modify the user information below."
                : "Fill in the information to create a new user."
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
                placeholder="Full name"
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
                placeholder="user@example.com"
                style={{
                  backgroundColor: 'white',
                  borderColor: '#E4BEF8',
                  color: '#4A1D3E'
                }}
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="role" className="text-right" style={{ color: '#4A1D3E', fontWeight: '500' }}>
                Role
              </Label>
              <Select
                value={formData.role}
                onValueChange={(value: string) =>
                  setFormData({ ...formData, role: value })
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
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent style={{ backgroundColor: 'white', borderColor: '#E4BEF8' }}>
                  <SelectItem value="visitor" style={{ color: '#4A1D3E' }}>Visitor</SelectItem>
                  <SelectItem value="founder" style={{ color: '#4A1D3E' }}>Founder</SelectItem>
                  <SelectItem value="investor" style={{ color: '#4A1D3E' }}>Investor</SelectItem>
                  <SelectItem value="admin" style={{ color: '#4A1D3E' }}>Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="submit"
              onClick={saveUser}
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
              {editingUser ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation for deleting user */}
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
              Are you sure you want to delete this user? This action cannot be undone.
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
