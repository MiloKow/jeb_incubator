"use client"

import { useState, useEffect, useMemo } from "react";
import { Search, Grid3X3, List, MapPin, Calendar, Tag } from "lucide-react";
import jsPDF from 'jspdf';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import ExportDropdown from '@/components/export-dropdown';
import Image from "next/image";
import { getFirstSentence } from "@/lib/utils";

type NewsItem = {
  id: number;
  title: string;
  description?: string | null;
  news_date?: string | null;
  location?: string | null;
  category?: string | null;
  image?: string | null;
  is_published?: boolean;
  view_count?: number;
};

import { API_BASE_URL } from '@/lib/config';

// Export helper
const exportNewsToCSV = (news: NewsItem[], filters: { search: string; category: string; location: string; year: string; }) => {
  const escapeCSV = (str: string) => (str.includes(',') || str.includes('"') || str.includes('\n') ? `"${str.replace(/"/g, '""')}"` : str);
  const headers = ["ID","Title","Date","Category","Location","Views","Description"]; 
  let csv = headers.join(',') + '\n';
  news.forEach(n => {
    csv += [
      n.id,
      escapeCSV(n.title || ""),
      n.news_date ? new Date(n.news_date).toLocaleDateString() : "",
      escapeCSV(n.category || ""),
      escapeCSV(n.location || ""),
      n.view_count ?? 0,
      escapeCSV(n.description || "")
    ].join(',') + '\n';
  });
  csv += '\n';
  csv += '--- Export Information ---\n';
  csv += `Export Date,${new Date().toLocaleDateString()}\n`;
  csv += `Count,${news.length}\n`;
  csv += `Search,${escapeCSV(filters.search || 'None')}\n`;
  csv += `Category,${escapeCSV(filters.category)}\n`;
  csv += `Location,${escapeCSV(filters.location)}\n`;
  csv += `Year,${escapeCSV(filters.year)}\n`;

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `news_catalog_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Export news to PDF helper
const exportNewsToPDF = async (news: NewsItem[], filters: { search: string; category: string; location: string; year: string; }) => {
  try {
    // Create PDF directly without html2canvas for better compatibility
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    // Add header
    pdf.setFontSize(20);
    pdf.setTextColor(107, 44, 145); // #6B2C91
    pdf.text('News Export', 20, 30);
    
    // Add generation info
    pdf.setFontSize(10);
    pdf.setTextColor(102, 102, 102);
    const generatedAt = new Date().toLocaleString();
    pdf.text(`Generated: ${generatedAt}`, 20, 40);
    
    // Add filters info
    pdf.setFontSize(9);
    pdf.text(`Filters - Search: "${filters.search || 'None'}", Category: "${filters.category}", Location: "${filters.location}", Year: "${filters.year}"`, 20, 45);
    pdf.text(`Total: ${news.length} items`, 20, 50);
    
    // Table headers
    let yPosition = 60;
    pdf.setFontSize(8);
    pdf.setTextColor(0, 0, 0);
    
    // Header background
    pdf.setFillColor(244, 231, 255); // #F4E7FF
    pdf.rect(20, yPosition - 5, 170, 8, 'F');
    
    // Headers
    pdf.text('ID', 22, yPosition);
    pdf.text('Title', 35, yPosition);
    pdf.text('Date', 80, yPosition);
    pdf.text('Category', 110, yPosition);
    pdf.text('Location', 140, yPosition);
    pdf.text('Views', 170, yPosition);
    
    yPosition += 10;
    
    // Add news data
    news.forEach((n, index) => {
      if (yPosition > 270) { // New page if needed
        pdf.addPage();
        yPosition = 20;
        
        // Repeat headers on new page
        pdf.setFillColor(244, 231, 255);
        pdf.rect(20, yPosition - 5, 170, 8, 'F');
        pdf.text('ID', 22, yPosition);
        pdf.text('Title', 35, yPosition);
        pdf.text('Date', 80, yPosition);
        pdf.text('Category', 110, yPosition);
        pdf.text('Location', 140, yPosition);
        pdf.text('Views', 170, yPosition);
        yPosition += 10;
      }
      
      // Alternate row colors
      if (index % 2 === 0) {
        pdf.setFillColor(249, 249, 249);
        pdf.rect(20, yPosition - 5, 170, 8, 'F');
      }
      
      // Data
      pdf.text(String(n.id), 22, yPosition);
      pdf.text((n.title || '').slice(0, 25) + (n.title && n.title.length > 25 ? '...' : ''), 35, yPosition);
      pdf.text(n.news_date ? new Date(n.news_date).toLocaleDateString() : '-', 80, yPosition);
      pdf.text((n.category || '').slice(0, 15), 110, yPosition);
      pdf.text((n.location || '').slice(0, 15), 140, yPosition);
      pdf.text(String(n.view_count ?? 0), 170, yPosition);
      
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
    const filename = `news_export_${new Date().toISOString().split('T')[0]}.pdf`;
    pdf.save(filename);
    
  } catch (error) {
    console.error('Error generating PDF:', error);
    window.alert('Une erreur est survenue lors de la génération du PDF. Veuillez réessayer.');
  }
};

export default function PublicNewsPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters state (mirror DA from project catalog)
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedLocation, setSelectedLocation] = useState("All");
  const [selectedYear, setSelectedYear] = useState("All");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  // État pour gérer l'affichage de la sidebar sur mobile
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${API_BASE_URL}/news`);
        if (!res.ok) throw new Error(`Failed to fetch news: ${res.status}`);
        const data: NewsItem[] = await res.json();
        setItems(Array.isArray(data) ? data : []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to fetch news");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Build filter options
  const categories = useMemo(() => ["All", ...Array.from(new Set(items.map(n => (n.category || '').trim()).filter(Boolean)))], [items]);
  const locations = useMemo(() => ["All", ...Array.from(new Set(items.map(n => (n.location || '').trim()).filter(Boolean)))], [items]);
  const years = useMemo(() => ["All", ...Array.from(new Set(items.map(n => n.news_date ? new Date(n.news_date).getFullYear().toString() : '').filter(Boolean)))], [items]);

  // Apply filters + sort by date desc
  const filtered = useMemo(() => {
    const list = items.filter(n => n.is_published !== false);
    const bySearch = list.filter(n => {
      const term = searchTerm.toLowerCase();
      return (
        n.title?.toLowerCase().includes(term) ||
        (n.description || '').toLowerCase().includes(term) ||
        (n.category || '').toLowerCase().includes(term) ||
        (n.location || '').toLowerCase().includes(term)
      );
    });
    const byCategory = selectedCategory === "All" ? bySearch : bySearch.filter(n => (n.category || "") === selectedCategory);
    const byLocation = selectedLocation === "All" ? byCategory : byCategory.filter(n => (n.location || "").includes(selectedLocation));
    const byYear = selectedYear === "All" ? byLocation : byLocation.filter(n => n.news_date && new Date(n.news_date).getFullYear().toString() === selectedYear);
    return byYear.sort((a, b) => {
      const aKey = a.news_date ? Date.parse(a.news_date) : 0;
      const bKey = b.news_date ? Date.parse(b.news_date) : 0;
      if (aKey === bKey) return (b.id ?? 0) - (a.id ?? 0);
      return bKey - aKey;
    });
  }, [items, searchTerm, selectedCategory, selectedLocation, selectedYear]);

  // Card gradient by category
  const categoryGradients: { [key: string]: string } = {
    Funding: "bg-gradient-to-br from-[#F18585] to-[#D5A8F2]",
    Event: "bg-gradient-to-br from-[#CB90F1] to-[#C174F2]",
    Announcement: "bg-gradient-to-br from-amber-400 to-orange-600",
    Default: "bg-gradient-to-br from-[#F18585] to-[#CB90F1]"
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full animate-pulse"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Loading news...</h3>
          <p className="text-gray-600">Please wait.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <span className="text-red-500 text-2xl">⚠</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error loading</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()} variant="hero">Retry</Button>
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
        
        {/* Sidebar */}
        <div className={`${isSidebarOpen ? 'block' : 'hidden'} md:block w-full md:w-80 bg-white/80 backdrop-blur-sm border-t md:border-t-0 md:border-r border-gray-200/50 md:sticky md:top-0 h-auto md:h-screen overflow-y-auto`}>
          <div className="p-4 sm:p-6">
            {/* Header */}
            <div className="mb-6 sm:mb-8">
              <div className="flex justify-between items-center">
                <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-[#F18585] to-[#CB90F1] bg-clip-text text-transparent mb-2">News Catalog</h1>
                <button 
                  className="md:hidden text-gray-500 hover:text-gray-700"
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <span className="text-2xl">&times;</span>
                </button>
              </div>
              <p className="text-gray-600 text-sm">Stay updated with the latest news and announcements</p>
            </div>

            {/* Search Bar */}
            <div className="relative mb-4 sm:mb-6">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search news, keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-200/50 focus:border-[#CB90F1] focus:ring-[#CB90F1]/20 text-sm"
              />
            </div>

            {/* Filters */}
            <div className="space-y-4 sm:space-y-6">
              {/* Category */}
              <div>
                <label className="flex items-center gap-2 font-semibold text-gray-900 mb-3 text-sm">
                  <Tag className="h-4 w-4 text-[#F18585]" />
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 border-gray-200/50 focus:border-[#CB90F1] focus:ring-[#CB90F1]/20"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Location */}
              <div>
                <label className="flex items-center gap-2 font-semibold text-gray-900 mb-3 text-sm">
                  <MapPin className="h-4 w-4 text-[#CB90F1]" />
                  Location
                </label>
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 border-gray-200/50 focus:border-[#CB90F1] focus:ring-[#CB90F1]/20"
                >
                  {locations.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>

              {/* Year */}
              <div>
                <label className="flex items-center gap-2 font-semibold text-gray-900 mb-3 text-sm">
                  <Calendar className="h-4 w-4 text-[#C174F2]" />
                  Year
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 border-gray-200/50 focus:border-[#CB90F1] focus:ring-[#CB90F1]/20"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              <Separator className="bg-gray-200/50" />

              <Button
                variant="outline"
                onClick={() => { setSelectedCategory("All"); setSelectedLocation("All"); setSelectedYear("All"); setSearchTerm(""); setIsSidebarOpen(false); }}
                className="w-full border-gray-200/50 hover:bg-gray-50"
              >
                Clear All Filters
              </Button>
            </div>
          </div>
        </div>

        {/* Main */}
        <div className="flex-1 p-4 sm:p-6 md:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 sm:mb-8 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Latest News</h2>
              <p className="text-gray-600 text-sm">{filtered.length} {filtered.length === 1 ? 'article' : 'articles'} found</p>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
              <ExportDropdown
                onExportCSV={() => exportNewsToCSV(filtered, { search: searchTerm, category: selectedCategory, location: selectedLocation, year: selectedYear })}
                onExportPDF={() => exportNewsToPDF(filtered, { search: searchTerm, category: selectedCategory, location: selectedLocation, year: selectedYear })}
                disabled={filtered.length === 0}
              />
              <div className="flex items-center gap-2 p-1 bg-gray-100 rounded-lg">
                <Button
                  variant={viewMode === "grid" ? "hero" : "ghost"}
                  size="icon"
                  onClick={() => setViewMode("grid")}
                  className={viewMode === "grid" ? "bg-white shadow-sm" : ""}
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "hero" : "ghost"}
                  size="icon"
                  onClick={() => setViewMode("list")}
                  className={viewMode === "list" ? "bg-white shadow-sm" : ""}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Grid/List */}
          <div className={`${
            viewMode === "grid" 
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6" 
              : "space-y-4"
          }`}>
            {filtered.map((n) => {
              const gradient = categoryGradients[n.category || "Default"] || categoryGradients["Default"];
              const hasImage = !!n.image;
              if (viewMode === "list") {
                return (
                  <a 
                    href={`/public/news/${n.id}`} 
                    key={n.id} 
                    className="group relative bg-white rounded-2xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300 border border-gray-100/50 overflow-hidden block"
                    onClick={() => setIsSidebarOpen(false)}
                  >
                    <div className={`absolute inset-0 ${gradient} opacity-3 group-hover:opacity-8 transition-all duration-300`} />
                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                      <div className="w-full sm:w-40 h-40 sm:h-24 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 relative">
                        {hasImage ? (
                          <Image src={n.image as string} alt={n.title} fill className="object-cover" />
                        ) : (
                          <div className={`w-full h-full ${gradient} opacity-20`} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-2 gap-2">
                          <h3 className="text-lg sm:text-xl font-bold text-gray-900 group-hover:text-[#C174F2] transition-colors truncate">{n.title}</h3>
                          <div className="flex gap-2 flex-wrap">
                            <Badge variant="secondary" className="bg-[#C174F2]/10 text-[#C174F2] text-xs">{n.category || 'News'}</Badge>
                            {n.news_date && <Badge variant="outline" className="border-[#F18585]/30 text-[#F18585] text-xs">{new Date(n.news_date).toLocaleDateString()}</Badge>}
                          </div>
                        </div>
                        {/* Affichage de la première phrase de la description */}
                        {n.description && (
                          <p className="text-gray-600 text-sm mb-2 leading-relaxed line-clamp-2">
                            {getFirstSentence(n.description, 140)}
                          </p>
                        )}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            {n.location && (<><MapPin className="h-4 w-4 text-[#CB90F1]" /><span>{n.location}</span></>)}
                          </div>
                          <span className="text-xs font-medium text-[#C174F2] group-hover:text-[#CB90F1] transition-colors">
                            Read More →
                          </span>
                        </div>
                      </div>
                    </div>
                  </a>
                );
              }
              return (
                <a 
                  href={`/public/news/${n.id}`} 
                  key={n.id} 
                  className="group relative bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border border-gray-100/50 overflow-hidden block"
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <div className={`absolute inset-0 ${gradient} opacity-3 group-hover:opacity-8 transition-all duration-300`} />
                  <div className={`absolute top-0 right-0 w-12 h-12 sm:w-16 sm:h-16 ${gradient} opacity-5 group-hover:opacity-10 rounded-bl-full transition-opacity duration-300`} />

                  <div className="relative z-10">
                    {hasImage && (
                      <div className="mb-4 overflow-hidden rounded-xl relative h-40 sm:h-48">
                        <Image src={n.image as string} alt={n.title} fill className="object-cover" />
                      </div>
                    )}

                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl ${gradient} flex-shrink-0 flex items-center justify-center shadow-md`}>
                        <span className="text-white font-bold text-sm sm:text-lg">{(n.category || 'N').charAt(0)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-2 sm:mb-3 group-hover:text-[#C174F2] transition-colors duration-300 leading-tight">
                          {n.title}
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="secondary" className="bg-[#C174F2]/10 text-[#C174F2] hover:bg-[#C174F2]/20 font-medium text-xs">
                            {n.category || 'News'}
                          </Badge>
                          {n.news_date && (
                            <Badge variant="outline" className="border-[#F18585]/30 text-[#F18585] hover:bg-[#F18585]/5 font-medium text-xs">
                              {new Date(n.news_date).toLocaleDateString()}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Affichage de la première phrase de la description */}
                    {n.description && (
                      <p className="text-gray-600 text-sm mb-4 leading-relaxed line-clamp-3">
                        {getFirstSentence(n.description, 160)}
                      </p>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-gray-600">
                        {n.location && (
                          <div className="flex items-center gap-1 sm:gap-2">
                            <MapPin className="h-3 w-3 sm:h-4 sm:w-4 text-[#CB90F1]" />
                            <span>{n.location}</span>
                          </div>
                        )}
                      </div>
                      <span className="text-sm font-medium text-[#C174F2] group-hover:text-[#CB90F1] transition-colors">
                        Read More →
                      </span>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="text-center py-12">
              <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-[#F18585]/20 to-[#CB90F1]/20 rounded-full flex items-center justify-center">
                <Search className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No news found</h3>
              <p className="text-gray-600 mb-4">Try adjusting your search or filters.</p>
              <Button 
                onClick={() => { setSearchTerm(""); setSelectedCategory("All"); setSelectedLocation("All"); setSelectedYear("All"); setIsSidebarOpen(false); }}
                variant="hero"
              >
                Clear all filters
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
