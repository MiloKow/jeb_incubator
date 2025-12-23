"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { API_BASE_URL } from "@/lib/config"
import { Badge } from "@/components/ui/badge"
import { Rocket, Users, Building2, Newspaper, Calendar, TrendingUp } from "lucide-react"
import { StartupViewAnalytics } from "@/components/StartupViewAnalytics"

// Types pour les données de l'API
interface Stats {
  users: number
  startups: number
  investors: number
  news: number
  events: number
}

interface Startup {
  id: number
  name: string
  email: string
  description: string
  sector: string
  maturity: string
  is_featured: boolean
}

interface User {
  id: number
  name: string
  email: string
  role: string
  is_active: boolean
  created_at: string
}


export default function AdminPage() {
  const [stats, setStats] = useState<Stats>({ users: 0, startups: 0, investors: 0, news: 0, events: 0 })
  const [startups, setStartups] = useState<Startup[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // Récupérer les statistiques générales
        const statsResponse = await fetch(`${API_BASE_URL}/stats`)
        const statsData = await statsResponse.json()
        setStats(statsData)

        // Récupérer les startups
        const startupsResponse = await fetch(`${API_BASE_URL}/startups?limit=10`)
        const startupsData = await startupsResponse.json()
        setStartups(startupsData)

        // Récupérer les utilisateurs
        const usersResponse = await fetch(`${API_BASE_URL}/users?limit=100`)
        const usersData = await usersResponse.json()
        setUsers(usersData)

      } catch (error) {
        console.error('Error loading data:', error)
        // Données de fallback en cas d'erreur
        setStats({ users: 0, startups: 0, investors: 0, news: 0, events: 0 })
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  // Calculer les statistiques des secteurs
  const sectorStats = startups.reduce((acc, startup) => {
    const sector = startup.sector || 'Non défini'
    acc[sector] = (acc[sector] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  // Calculer les statistiques des rôles utilisateurs
  const roleStats = users.reduce((acc, user) => {
    const role = user.role || 'visitor'
    acc[role] = (acc[role] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Administrator Dashboard</h1>
        <p className="text-muted-foreground text-sm sm:text-base">Overview of JEB Incubator data</p>
      </div>

      {/* Statistiques générales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6">
        <Card className="bg-white/70 backdrop-blur-sm shadow-admin">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Startups</CardTitle>
            <Rocket className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold">{stats.startups}</div>
            <p className="text-xs text-muted-foreground">Total startups</p>
          </CardContent>
        </Card>

        <Card className="bg-white/70 backdrop-blur-sm shadow-admin">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Users</CardTitle>
            <Users className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold">{stats.users}</div>
            <p className="text-xs text-muted-foreground">Registered users</p>
          </CardContent>
        </Card>

        <Card className="bg-white/70 backdrop-blur-sm shadow-admin">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Investors</CardTitle>
            <Building2 className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold">{stats.investors}</div>
            <p className="text-xs text-muted-foreground">Active investors</p>
          </CardContent>
        </Card>

        <Card className="bg-white/70 backdrop-blur-sm shadow-admin">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">News</CardTitle>
            <Newspaper className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold">{stats.news}</div>
            <p className="text-xs text-muted-foreground">Published articles</p>
          </CardContent>
        </Card>

        <Card className="bg-white/70 backdrop-blur-sm shadow-admin">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Events</CardTitle>
            <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold">{stats.events}</div>
            <p className="text-xs text-muted-foreground">Organized events</p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics des vues des startups */}
      <StartupViewAnalytics />

      {/* Grille d'analyse des données */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Répartition par secteur */}
        <Card className="bg-white/70 backdrop-blur-sm shadow-admin">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Distribution by Sector</CardTitle>
            <CardDescription className="text-sm">Startup distribution by activity domain</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4">
            {Object.entries(sectorStats).slice(0, 6).map(([sector, count], index) => (
              <div key={sector} className="flex items-center justify-between">
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <div
                    className="w-3 h-3 sm:w-4 sm:h-4 rounded-full"
                    style={{ backgroundColor: `hsl(${index * 60}, 70%, 60%)` }}
                  />
                  <span className="text-xs sm:text-sm font-medium truncate">{sector}</span>
                </div>
                <Badge variant="secondary" className="text-xs">{count} startup{count > 1 ? 's' : ''}</Badge>
              </div>
            ))}
            {Object.keys(sectorStats).length === 0 && (
              <p className="text-center text-muted-foreground py-4">No data available</p>
            )}
          </CardContent>
        </Card>

        {/* Répartition par rôle utilisateur */}
        <Card className="bg-white/70 backdrop-blur-sm shadow-admin">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Users by Role</CardTitle>
            <CardDescription className="text-sm">User distribution by account type</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 sm:space-y-4">
            {Object.entries(roleStats).map(([role, count], index) => {
              const roleLabels: Record<string, string> = {
                admin: 'Administrators',
                startup: 'Startups',
                investor: 'Investors',
                partner: 'Partners',
                visitor: 'Visitors',
                founder: 'Founders'
              }
              return (
                <div key={role} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 sm:space-x-3">
                    <div
                      className="w-3 h-3 sm:w-4 sm:h-4 rounded-full"
                      style={{ backgroundColor: `hsl(${index * 45}, 65%, 55%)` }}
                    />
                    <span className="text-xs sm:text-sm font-medium truncate">{roleLabels[role] || role}</span>
                  </div>
                  <Badge variant="secondary" className="text-xs">{count} user{count > 1 ? 's' : ''}</Badge>
                </div>
              )
            })}
            {Object.keys(roleStats).length === 0 && (
              <p className="text-center text-muted-foreground py-4">No data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Liste des startups récentes */}
      {startups.length > 0 && (
        <Card className="bg-white/70 backdrop-blur-sm shadow-admin">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Recent Startups</CardTitle>
            <CardDescription className="text-sm">Latest startups added to the incubator</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {startups.slice(0, 6).map((startup) => (
                <div
                  key={startup.id}
                  className="p-3 sm:p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-xs sm:text-sm truncate">{startup.name}</h4>
                    {startup.is_featured && (
                      <Badge variant="secondary" className="ml-2 text-xs">
                        <TrendingUp className="w-2 h-2 sm:w-3 sm:h-3 mr-1" />
                        Featured
                      </Badge>
                    )}
                  </div>
                  {startup.sector && (
                    <Badge variant="outline" className="text-xs mb-2">
                      {startup.sector}
                    </Badge>
                  )}
                  {startup.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {startup.description}
                    </p>
                  )}
                  {startup.maturity && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Maturity: {startup.maturity}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
