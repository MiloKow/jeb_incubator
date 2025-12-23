"use client";

import { useState } from "react";
import Image from "next/image";
import { Calendar } from "lucide-react";
import { API_BASE_URL } from "@/lib/config";

interface EventImageProps {
  eventId: number;
  eventName: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
  apiBaseUrl?: string;
}

export default function EventImage({
  eventId,
  eventName,
  width,
  height,
  fill = false,
  className = "",
  apiBaseUrl = API_BASE_URL + ""
}: EventImageProps) {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const handleImageError = () => {
    setImageError(true);
    setImageLoading(false);
  };

  const handleImageLoad = () => {
    setImageLoading(false);
  };

  if (imageError) {
    // Fallback placeholder when image fails to load
    return (
      <div
        className={`bg-gradient-to-br from-[#C174F2] to-[#CB90F1] flex items-center justify-center ${className}`}
        style={{
          width: fill ? "100%" : width,
          height: fill ? "100%" : height
        }}
      >
        <Calendar className="h-8 w-8 text-white/70" />
      </div>
    );
  }

  return (
    <>
      {imageLoading && (
        <div
          className={`bg-gray-200 animate-pulse flex items-center justify-center ${className}`}
          style={{
            width: fill ? "100%" : width,
            height: fill ? "100%" : height
          }}
        >
          <Calendar className="h-8 w-8 text-gray-400" />
        </div>
      )}
      <Image
        src={`${apiBaseUrl}/events/${eventId}/image`}
        alt={eventName}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        fill={fill}
        className={`${className} ${imageLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
        onError={handleImageError}
        onLoad={handleImageLoad}
        priority={false}
        unoptimized={true} // This helps with external images
      />
    </>
  );
}
