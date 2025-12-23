import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Users, MapPin, TrendingUp } from "lucide-react";

interface ProjectCardProps {
  id?: number;
  name: string;
  description: string;
  founders: string[];
  sector: string;
  stage: string;
  location: string;
  fundingRaised?: string;
  logoUrl?: string;
  gradient?: string;
  viewMode?: "grid" | "list";
  onViewDetails?: (id: number) => void;
  viewCount?: number;
}

export const ProjectCard = ({ 
  id,
  name, 
  description, 
  founders,
  sector, 
  stage, 
  location, 
  fundingRaised,
  gradient = "bg-gradient-to-br from-[#F18585] to-[#D5A8F2]",
  viewMode = "grid",
  onViewDetails
}: ProjectCardProps) => {
  
  if (viewMode === "list") {
    return (
      <div className="group relative bg-white rounded-2xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300 border border-gray-100/50 overflow-hidden">
        <div className={`absolute inset-0 ${gradient} opacity-3 group-hover:opacity-8 transition-opacity duration-300`} />
        
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
          {/* Logo placeholder */}
          <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-xl ${gradient} flex-shrink-0 flex items-center justify-center shadow-sm self-start`}>
            <span className="text-white font-bold text-sm sm:text-lg">{name.charAt(0)}</span>
          </div>
          
          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-2 gap-2">
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 group-hover:text-[#C174F2] transition-colors truncate">
                {name}
              </h3>
              <div className="flex gap-2 flex-wrap">
                <Badge variant="secondary" className="bg-[#C174F2]/10 text-[#C174F2] text-xs">
                  {sector}
                </Badge>
                <Badge variant="outline" className="border-[#F18585]/30 text-[#F18585] text-xs">
                  {stage}
                </Badge>
              </div>
            </div>
            
            <p className="text-gray-600 text-sm mb-3 line-clamp-2">
              {description}
            </p>
            
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4 text-[#F18585]" />
                <span className="truncate">{founders[0]}</span>
              </div>
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4 text-[#CB90F1]" />
                <span>{location}</span>
              </div>
              {fundingRaised && (
                <div className="flex items-center gap-1">
                  <TrendingUp className="h-4 w-4 text-[#C174F2]" />
                  <span className="font-medium">{fundingRaised}</span>
                </div>
              )}
            </div>
          </div>
          
          {/* CTA */}
          <div className="flex-shrink-0 self-start sm:self-auto">
            <Button 
              onClick={() => id && onViewDetails?.(id)}
              variant="outline" 
              className="group-hover:border-[#C174F2] group-hover:text-[#C174F2] group-hover:bg-[#C174F2]/5 transition-all duration-300 text-sm px-3 sm:px-4 py-2 w-full sm:w-auto"
            >
              View
              <ExternalLink className="ml-1 h-3 w-3" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Grid view (default) - Modified to fix button at bottom
  return (
    <div className="group relative bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border border-gray-100/50 overflow-hidden h-full flex flex-col">
      {/* Enhanced background gradient */}
      <div className={`absolute inset-0 ${gradient} opacity-3 group-hover:opacity-8 transition-all duration-300`} />
      
      {/* Decorative corner accent */}
      <div className={`absolute top-0 right-0 w-12 h-12 sm:w-16 sm:h-16 ${gradient} opacity-5 group-hover:opacity-10 rounded-bl-full transition-opacity duration-300`} />
      
      <div className="relative z-10 flex flex-col h-full">
        {/* Header with logo */}
        <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6 flex-shrink-0">
          <div className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl ${gradient} flex-shrink-0 flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow duration-300`}>
            <span className="text-white font-bold text-sm sm:text-lg">{name.charAt(0)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-2 sm:mb-3 group-hover:text-[#C174F2] transition-colors duration-300 leading-tight">
              {name}
            </h3>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="bg-[#C174F2]/10 text-[#C174F2] hover:bg-[#C174F2]/20 font-medium text-xs">
                {sector}
              </Badge>
              <Badge variant="outline" className="border-[#F18585]/30 text-[#F18585] hover:bg-[#F18585]/5 font-medium text-xs">
                {stage}
              </Badge>
            </div>
          </div>
        </div>

        {/* Description - with flex-grow to push button to bottom */}
        <div className="flex-grow">
          <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-4 sm:mb-6 line-clamp-3 transition-colors duration-300">
            {description}
          </p>
        </div>

        {/* Meta information */}
        <div className="space-y-2 sm:space-y-3 mb-6 sm:mb-8 flex-shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-gray-600 transition-colors duration-300">
            <div className="flex items-center gap-1 sm:gap-2">
              <Users className="h-3 w-3 sm:h-4 sm:w-4 text-[#F18585]" />
              <span className="font-medium">Founders:</span>
            </div>
            <span className="truncate">{founders.join(', ')}</span>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0 text-xs sm:text-sm">
            <div className="flex items-center gap-1 sm:gap-2 text-gray-600 transition-colors duration-300">
              <MapPin className="h-3 w-3 sm:h-4 sm:w-4 text-[#CB90F1]" />
              <span>{location}</span>
            </div>
            {fundingRaised && (
              <div className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 bg-gradient-to-r from-[#C174F2]/8 to-[#F18585]/8 group-hover:from-[#C174F2]/12 group-hover:to-[#F18585]/12 rounded-full transition-colors duration-300 self-start sm:self-auto">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-[#C174F2]" />
                <span className="font-semibold text-[#C174F2] text-xs sm:text-sm">{fundingRaised} raised</span>
              </div>
            )}
          </div>
        </div>

        {/* Enhanced CTA - fixed at bottom */}
        <div className="mt-auto">
          <Button 
            onClick={() => id && onViewDetails?.(id)}
            className="w-full bg-gradient-to-r from-[#F18585] to-[#C174F2] hover:from-[#F18585]/90 hover:to-[#C174F2]/90 text-white font-semibold py-2 sm:py-3 rounded-lg sm:rounded-xl shadow-sm hover:shadow-md transition-all duration-300 group-hover:scale-[1.01] text-sm sm:text-base"
          >
            View Project Details
            <ExternalLink className="ml-2 h-3 w-3 sm:h-4 sm:w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};