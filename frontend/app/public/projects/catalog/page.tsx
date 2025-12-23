"use client"

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import jsPDF from 'jspdf';
import { Search, Grid3X3, List, MapPin, TrendingUp, Briefcase, X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ProjectCard } from "@/components/ui/project-card";
import { Separator } from "@/components/ui/separator";
import { ExportDropdown } from "@/components/export-dropdown";
import { useAuth } from "@/contexts/AuthContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Types for API data
interface Startup {
  id: number;
  name: string;
  email: string;
  description: string | null;
  sector: string | null;
  maturity: string | null;
  website_url: string | null;
  location?: string;
  is_featured: boolean;
  logo?: string | null;
  created_at: string;
  view_count?: number; // Ajout du champ view_count
  founders?: Array<{
    name: string;
    email: string | null;
    role: string | null;
  }>;
}

// Enhanced startup interface for display
interface DisplayStartup {
  id: number;
  name: string;
  description: string;
  founders: string[];
  sector: string;
  stage: string;
  location: string;
  fundingRaised?: string;
  gradient: string;
  viewCount: number; // Ajout du compteur de vues
}

import { API_BASE_URL } from '@/lib/config';

// Gradient mappings for sectors
const sectorGradients: { [key: string]: string } = {
  "GreenTech": "bg-gradient-to-br from-green-400 to-emerald-600",
  "HealthTech": "bg-gradient-to-br from-blue-400 to-cyan-600",
  "EdTech": "bg-gradient-to-br from-purple-400 to-pink-600",
  "FinTech": "bg-gradient-to-br from-orange-400 to-red-600",
  "SpaceTech": "bg-gradient-to-br from-indigo-400 to-purple-600",
  "AgriTech": "bg-gradient-to-br from-yellow-400 to-orange-600",
  "Default": "bg-gradient-to-br from-[#F18585] to-[#D5A8F2]"
};

// Function to export filtered startups to CSV
const exportToCSV = (startups: DisplayStartup[], filters: {
  search: string;
  sector: string;
  stage: string;
  location: string;
}) => {
  const escapeCSV = (str: string) => {
    // If the string contains commas, quotes or line breaks, wrap it in quotes
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      // Escape quotes by doubling them
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const formatDate = () => {
    return new Date().toLocaleDateString('en-US');
  };

  // CSV headers
  const headers = [
    'ID',
    'Name',
    'Description',
    'Sector',
    'Stage',
    'Location',
    'Founders',
    'Funding Raised'
  ];

  let csv = headers.join(',') + '\n';

  // Add data for each startup
  startups.forEach((startup) => {
    const row = [
      startup.id.toString(),
      escapeCSV(startup.name),
      escapeCSV(startup.description),
      escapeCSV(startup.sector),
      escapeCSV(startup.stage),
      escapeCSV(startup.location),
      escapeCSV(startup.founders.join('; ')), // Separate founders with semicolons
      escapeCSV(startup.fundingRaised || 'Not specified')
    ];
    
    csv += row.join(',') + '\n';
  });

  // Add metadata at the bottom
  csv += '\n';
  csv += '--- Export Information ---\n';
  csv += `Export Date,${formatDate()}\n`;
  csv += `Number of Startups,${startups.length}\n`;
  csv += `Search Term,${escapeCSV(filters.search || 'None')}\n`;
  csv += `Sector Filter,${escapeCSV(filters.sector)}\n`;
  csv += `Stage Filter,${escapeCSV(filters.stage)}\n`;
  csv += `Location Filter,${escapeCSV(filters.location)}\n`;

  return csv;
};

// Function to download CSV file
const downloadCSV = (csvContent: string, filename: string) => {
  // Ajouter le BOM UTF-8 pour assurer l'encodage correct dans LibreOffice/Excel
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Export startups to PDF helper
const exportToPDF = async (startups: DisplayStartup[], filters: { search: string; sector: string; stage: string; location: string; }) => {
  try {
    // Create PDF directly without html2canvas for better compatibility
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    // Add header
    pdf.setFontSize(20);
    pdf.setTextColor(107, 44, 145); // #6B2C91
    pdf.text('Startups Catalog Export', 20, 30);
    
    // Add generation info
    pdf.setFontSize(10);
    pdf.setTextColor(102, 102, 102);
    const generatedAt = new Date().toLocaleString();
    pdf.text(`Generated: ${generatedAt}`, 20, 40);
    
    // Add filters info
    pdf.setFontSize(9);
    pdf.text(`Filters - Search: "${filters.search || 'None'}", Sector: "${filters.sector}", Stage: "${filters.stage}", Location: "${filters.location}"`, 20, 45);
    pdf.text(`Total: ${startups.length} items`, 20, 50);
    
    // Table headers
    let yPosition = 60;
    pdf.setFontSize(8);
    pdf.setTextColor(0, 0, 0);
    
    // Header background
    pdf.setFillColor(244, 231, 255); // #F4E7FF
    pdf.rect(20, yPosition - 5, 170, 8, 'F');
    
    // Headers
    pdf.text('ID', 22, yPosition);
    pdf.text('Name', 35, yPosition);
    pdf.text('Sector', 70, yPosition);
    pdf.text('Stage', 100, yPosition);
    pdf.text('Location', 130, yPosition);
    pdf.text('Founders', 160, yPosition);
    
    yPosition += 10;
    
    // Add startup data
    startups.forEach((s, index) => {
      if (yPosition > 270) { // New page if needed
        pdf.addPage();
        yPosition = 20;
        
        // Repeat headers on new page
        pdf.setFillColor(244, 231, 255);
        pdf.rect(20, yPosition - 5, 170, 8, 'F');
        pdf.text('ID', 22, yPosition);
        pdf.text('Name', 35, yPosition);
        pdf.text('Sector', 70, yPosition);
        pdf.text('Stage', 100, yPosition);
        pdf.text('Location', 130, yPosition);
        pdf.text('Founders', 160, yPosition);
        yPosition += 10;
      }
      
      // Alternate row colors
      if (index % 2 === 0) {
        pdf.setFillColor(249, 249, 249);
        pdf.rect(20, yPosition - 5, 170, 8, 'F');
      }
      
      // Data
      pdf.text(String(s.id), 22, yPosition);
      pdf.text((s.name || '').slice(0, 20) + (s.name && s.name.length > 20 ? '...' : ''), 35, yPosition);
      pdf.text((s.sector || '').slice(0, 15), 70, yPosition);
      pdf.text((s.stage || '').slice(0, 15), 100, yPosition);
      pdf.text((s.location || '').slice(0, 15), 130, yPosition);
      pdf.text(String(s.founders.length), 160, yPosition);
      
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
    const filename = `startups_catalog_${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(filename);
    
  } catch (error) {
    console.error('Error generating PDF:', error);
    window.alert('Une erreur est survenue lors de la génération du PDF. Veuillez réessayer.');
  }
};

export default function PublicCatalogPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSector, setSelectedSector] = useState("All");
  const [selectedStage, setSelectedStage] = useState("All");
  const [selectedLocation, setSelectedLocation] = useState("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [startups, setStartups] = useState<DisplayStartup[]>([]);
  const [filteredStartups, setFilteredStartups] = useState<DisplayStartup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // État pour gérer l'affichage de la sidebar sur mobile
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Available filter options
  const [sectors, setSectors] = useState<string[]>(["All"]);
  const [stages, setStages] = useState<string[]>(["All"]);
  const [locations, setLocations] = useState<string[]>(["All"]);

  // Handle navigation to project details
  const handleViewProjectDetails = async (projectId: number) => {
    try {
      // Incrémenter le compteur de vues via l'API
      const response = await fetch(`${API_BASE_URL}/startups/${projectId}/increment-view`, {
        method: 'POST',
      });
      
      if (!response.ok) {
        console.error('Failed to increment view count');
      } else {
        // Mettre à jour le compteur de vues dans l'état local
        const updatedStartups = startups.map(startup => {
          if (startup.id === projectId) {
            return {
              ...startup,
              viewCount: startup.viewCount + 1
            };
          }
          return startup;
        });
        
        setStartups(updatedStartups);
      }
    } catch (error) {
      console.error('Error incrementing view count:', error);
    }
    
    // Naviguer vers la page de détails du projet
    router.push(`/public/projects/${projectId}`);
  };

  // Handle CSV export
  const handleExportCSV = () => {
    const currentFilters = {
      search: searchTerm,
      sector: selectedSector,
      stage: selectedStage,
      location: selectedLocation
    };
    
    const csvContent = exportToCSV(filteredStartups, currentFilters);
    const filename = `startups_catalog_${new Date().toISOString().split('T')[0]}.csv`;
    downloadCSV(csvContent, filename);
  };

  // Handle PDF export
  const handleExportPDF = async () => {
    const currentFilters = {
      search: searchTerm,
      sector: selectedSector,
      stage: selectedStage,
      location: selectedLocation
    };
    
    await exportToPDF(filteredStartups, currentFilters);
  };

  // Fetch data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch startups
        const startupsResponse = await fetch(`${API_BASE_URL}/startups`);
        if (!startupsResponse.ok) {
          throw new Error(`Failed to fetch startups: ${startupsResponse.status}`);
        }
        const startupsData: Startup[] = await startupsResponse.json();

        // Transform data for display
        const displayStartups: DisplayStartup[] = startupsData.map((startup) => {
          // Use founders from the API response directly
          let foundersNames: string[] = [];
          
          if (startup.founders && startup.founders.length > 0) {
            foundersNames = startup.founders.map((founder) => founder.name);
          } else {
            // Fallback to generic founder name if no founders found
            foundersNames = [`Founder of ${startup.name}`];
          }
          
          return {
            id: startup.id,
            name: startup.name,
            description: startup.description || "No description available",
            founders: foundersNames,
            sector: startup.sector || "Technology",
            stage: startup.maturity || "Early Stage",
            location: "France", // Mock location since it's not in the API yet
            gradient: sectorGradients[startup.sector || "Default"] || sectorGradients["Default"],
            viewCount: startup.view_count || 0 // Ajout du compteur de vues
          };
        });

        setStartups(displayStartups);

        // Extract unique values for filters
        const uniqueSectors = ["All", ...Array.from(new Set(displayStartups.map(s => s.sector).filter(Boolean)))];
        const uniqueStages = ["All", ...Array.from(new Set(displayStartups.map(s => s.stage).filter(Boolean)))];
        const uniqueLocations = ["All", ...Array.from(new Set(displayStartups.map(s => s.location).filter(Boolean)))];

        setSectors(uniqueSectors);
        setStages(uniqueStages);
        setLocations(uniqueLocations);

      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch data");
        console.error("Error fetching startups:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter startups based on search and filters
  useEffect(() => {
    const filtered = startups.filter(startup => {
      const matchesSearch = startup.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          startup.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          startup.founders.some(founder => founder.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesSector = selectedSector === "All" || startup.sector === selectedSector;
      const matchesStage = selectedStage === "All" || startup.stage === selectedStage;
      const matchesLocation = selectedLocation === "All" || startup.location.includes(selectedLocation);

      return matchesSearch && matchesSector && matchesStage && matchesLocation;
    });

    setFilteredStartups(filtered);
  }, [searchTerm, selectedSector, selectedStage, selectedLocation, startups]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center p-4">
          <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full animate-pulse"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Loading startups...</h3>
          <p className="text-gray-600">Please wait while we fetch the latest data.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center p-4 max-w-md">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <span className="text-red-500 text-2xl">⚠</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error loading data</h3>
          <p className="text-gray-600 mb-4 text-sm">{error}</p>
          <Button 
            onClick={() => window.location.reload()}
            variant="hero"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="flex flex-col md:flex-row">
        {/* Mobile filter button */}
        <div className="md:hidden p-4">
          <Button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="w-full bg-[#C174F2] hover:bg-[#CB90F1] text-white"
          >
            {isSidebarOpen ? 'Hide Filters' : 'Show Filters'}
          </Button>
        </div>
        
        {/* Sidebar - appears on the left on larger screens, below content on small screens */}
        <div className={`${isSidebarOpen ? 'block' : 'hidden'} md:block w-full md:w-80 bg-white/80 backdrop-blur-sm border-t md:border-t-0 md:border-r border-gray-200/50 md:sticky md:top-0 h-auto md:h-screen overflow-y-auto`}>
          <div className="p-4 sm:p-6">
            {/* Header */}
            <div className="mb-6 sm:mb-8">
              <div className="flex justify-between items-center">
                <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-[#F18585] to-[#CB90F1] bg-clip-text text-transparent mb-2">
                  Project Catalog
                </h1>
                <button 
                  className="md:hidden text-gray-500 hover:text-gray-700"
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              <p className="text-gray-600 text-sm">
                Discover innovative startups and their journeys
              </p>
            </div>

            {/* Search Bar */}
            <div className="relative mb-4 sm:mb-6">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search startups, founders, or keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-200/50 focus:border-[#CB90F1] focus:ring-[#CB90F1]/20 text-sm"
              />
            </div>

            {/* Filters */}
            <div className="space-y-4 sm:space-y-6">
              {/* Sector Filter */}
              <div>
                <label className="flex items-center gap-2 font-semibold text-gray-900 mb-3 text-sm">
                  <Briefcase className="h-4 w-4 text-[#F18585]" />
                  Sector
                </label>
                <Select value={selectedSector} onValueChange={setSelectedSector}>
                  <SelectTrigger className="w-full border-gray-200/50 focus:border-[#CB90F1] focus:ring-[#CB90F1]/20">
                    <SelectValue placeholder="Select a sector" />
                  </SelectTrigger>
                  <SelectContent>
                    {sectors.map(sector => (
                      <SelectItem key={sector} value={sector}>
                        <div className="flex items-center justify-between w-full">
                          <span>{sector}</span>
                          {sector !== "All" && (
                            <Badge variant="secondary" className="ml-2 text-xs">
                              {startups.filter(s => s.sector === sector).length}
                            </Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Stage Filter */}
              <div>
                <label className="flex items-center gap-2 font-semibold text-gray-900 mb-3 text-sm">
                  <TrendingUp className="h-4 w-4 text-[#CB90F1]" />
                  Funding Stage
                </label>
                <Select value={selectedStage} onValueChange={setSelectedStage}>
                  <SelectTrigger className="w-full border-gray-200/50 focus:border-[#CB90F1] focus:ring-[#CB90F1]/20">
                    <SelectValue placeholder="Select a stage" />
                  </SelectTrigger>
                  <SelectContent>
                    {stages.map(stage => (
                      <SelectItem key={stage} value={stage}>
                        <div className="flex items-center justify-between w-full">
                          <span>{stage}</span>
                          {stage !== "All" && (
                            <Badge variant="secondary" className="ml-2 text-xs">
                              {startups.filter(s => s.stage === stage).length}
                            </Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Location Filter */}
              <div>
                <label className="flex items-center gap-2 font-semibold text-gray-900 mb-3 text-sm">
                  <MapPin className="h-4 w-4 text-[#F18585]" />
                  Location
                </label>
                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger className="w-full border-gray-200/50 focus:border-[#CB90F1] focus:ring-[#CB90F1]/20">
                    <SelectValue placeholder="Select a location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map(location => (
                      <SelectItem key={location} value={location}>
                        <div className="flex items-center justify-between w-full">
                          <span>{location}</span>
                          {location !== "All" && (
                            <Badge variant="secondary" className="ml-2 text-xs">
                              {startups.filter(s => s.location.includes(location)).length}
                            </Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Separator className="bg-gray-200/50" />

              {/* Clear Filters Button */}
              <Button 
                variant="outline" 
                onClick={() => {
                  setSelectedSector("All");
                  setSelectedStage("All");
                  setSelectedLocation("All");
                  setSearchTerm("");
                  setIsSidebarOpen(false);
                }}
                className="w-full border-gray-200/50 hover:bg-gray-50"
              >
                Clear All Filters
              </Button>
            </div>
          </div>
        </div>

        {/* Main Content - filters will appear below on small screens */}
        <div className="flex-1 p-4 sm:p-6 md:p-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                Startup Showcase
              </h2>
              <p className="text-gray-600 text-sm sm:text-base">
                {filteredStartups.length} {filteredStartups.length === 1 ? 'startup' : 'startups'} found
              </p>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
              {/* Create Project Button */}
              {user ? (
                <Button
                  onClick={() => router.push('/public/projects/catalog/create')}
                  className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white font-semibold px-6 py-2 rounded-lg shadow-sm hover:shadow-md transition-all duration-300"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Project
                </Button>
              ) : (
                <Button
                  onClick={() => router.push('/login?redirect=/public/projects/catalog/create')}
                  className="bg-gradient-to-r from-[#F18585] to-[#CB90F1] hover:from-[#F18585]/90 hover:to-[#CB90F1]/90 text-white font-semibold px-6 py-2 rounded-lg shadow-sm hover:shadow-md transition-all duration-300"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Sign in to Create Project
                </Button>
              )}

              {/* Export Dropdown */}
              <ExportDropdown
                onExportCSV={handleExportCSV}
                onExportPDF={handleExportPDF}
                disabled={filteredStartups.length === 0}
              />

              {/* View Toggle */}
              <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
                <Button
                  variant={viewMode === "grid" ? "hero" : "ghost"}
                  size="icon"
                  onClick={() => setViewMode("grid")}
                  className={`h-8 w-8 ${viewMode === "grid" ? "bg-white shadow-sm" : ""}`}
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "hero" : "ghost"}
                  size="icon"
                  onClick={() => setViewMode("list")}
                  className={`h-8 w-8 ${viewMode === "list" ? "bg-white shadow-sm" : ""}`}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Startups Grid/List */}
          <div className={`${
              viewMode === "grid" 
                ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6" 
                : "space-y-4 sm:space-y-6"
            }`}>
            {filteredStartups.map((startup, index) => (
              <div key={startup.id}>
                <ProjectCard
                  id={startup.id}
                  name={startup.name}
                  description={startup.description}
                  founders={startup.founders}
                  sector={startup.sector}
                  stage={startup.stage}
                  location={startup.location}
                  fundingRaised={startup.fundingRaised}
                  gradient={startup.gradient}
                  viewMode={viewMode}
                  onViewDetails={handleViewProjectDetails}
                  viewCount={startup.viewCount} // Passage du compteur de vues
                />
              </div>
            ))}
          </div>

          {/* Empty State */}
          {filteredStartups.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-[#F18585]/20 to-[#CB90F1]/20 rounded-full flex items-center justify-center">
                <Search className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No startups found
              </h3>
              <p className="text-gray-600 mb-4">
                Try adjusting your search terms or filters to find what you&apos;re looking for.
              </p>
              <div>
                <Button 
                  onClick={() => {
                    setSearchTerm("");
                    setSelectedSector("All");
                    setSelectedStage("All");
                    setSelectedLocation("All");
                    setIsSidebarOpen(false);
                  }}
                  variant="hero"
                >
                  Clear all filters
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
