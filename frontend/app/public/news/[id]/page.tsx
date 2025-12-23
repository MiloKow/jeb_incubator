"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, MapPin, Calendar as CalendarIcon, Eye } from "lucide-react";
import Image from "next/image";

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

export default function PublicNewsDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [news, setNews] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/news/${params.id}`);
        if (!res.ok) throw new Error(`Failed to fetch news: ${res.status}`);
        const data: NewsItem = await res.json();
        setNews(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to fetch news");
      } finally {
        setLoading(false);
      }
    };
    if (params?.id) load();
  }, [params?.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#F18585] to-[#CB90F1] rounded-full animate-pulse"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Loading article...</h3>
          <p className="text-gray-600">Please wait.</p>
        </div>
      </div>
    );
  }

  if (error || !news) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Article not found</h3>
          <p className="text-gray-600 mb-4">{error || "This article does not exist or was removed."}</p>
          <Button onClick={() => router.push("/public/news")}>Back to news</Button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="max-w-3xl mx-auto px-6 pt-24 pb-16">
        {news.image && (
          <div className="mb-8 overflow-hidden rounded-2xl shadow-sm relative h-60 sm:h-80">
            <Image src={news.image} alt={news.title} fill className="object-cover" />
          </div>
        )}
        <div className="mb-6">
          <Button variant="ghost" onClick={() => router.back()} className="px-0 text-gray-600 hover:text-[#C174F2]">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
        </div>

        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">{news.title}</h1>

        <div className="flex flex-wrap items-center gap-2 mb-6">
          {news.category && (
            <Badge variant="secondary" className="bg-[#C174F2]/10 text-[#C174F2]">{news.category}</Badge>
          )}
          {news.news_date && (
            <Badge variant="outline" className="border-[#F18585]/30 text-[#F18585]">
              <CalendarIcon className="h-3 w-3 mr-1" /> {new Date(news.news_date).toLocaleDateString()}
            </Badge>
          )}
          {news.location && (
            <Badge variant="outline" className="border-gray-200 text-gray-700">
              <MapPin className="h-3 w-3 mr-1" /> {news.location}
            </Badge>
          )}
          <span className="text-gray-500 text-sm flex items-center gap-1 ml-auto">
            <Eye className="h-3 w-3" /> {news.view_count ?? 0} views
          </span>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none text-gray-800">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{news.description || ""}</ReactMarkdown>
        </article>
      </div>
    </main>
  );
}


