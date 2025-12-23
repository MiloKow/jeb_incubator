"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { Megaphone } from "lucide-react";
import { getFirstSentence } from "@/lib/utils";

type NewsItem = {
  id: number;
  title: string;
  description?: string;
  news_date?: string | null;
  location?: string | null;
  category?: string | null;
  is_published?: boolean;
  view_count?: number;
  image?: string | null;
};

import { API_BASE_URL } from '@/lib/config';

export const NewsSection = () => {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    const run = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/news`);
        if (!res.ok) throw new Error("Failed to load news");
        const data: NewsItem[] = await res.json();
        if (isMounted) setItems(Array.isArray(data) ? data : []);
      } catch {
        if (isMounted) setItems([]);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    run();
    return () => {
      isMounted = false;
    };
  }, []);

  const topThree = useMemo(() => {
    const published = items.filter((n) => n.is_published !== false);
    return published
      .sort((a, b) => {
        const aKey = a.news_date ? Date.parse(a.news_date) : 0;
        const bKey = b.news_date ? Date.parse(b.news_date) : 0;
        if (aKey === bKey) return (b.id ?? 0) - (a.id ?? 0);
        return bKey - aKey;
      })
      .slice(0, 3);
  }, [items]);

  return (
    <section className="py-20 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12">
          <div>
            <h2 className="text-4xl font-bold mb-4">News</h2>
            <p className="text-lg text-gray-600">Updates & articles • Press releases</p>
          </div>
          <Link href="/public/news">
            <Button variant="outline" size="lg">
              <Megaphone className="h-4 w-4 mr-2" />
              View all news
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {loading ? (
            [0, 1, 2].map((i) => (
              <div key={i} className="bg-white border border-gray-100/50 rounded-2xl p-6">
                <div className="h-4 w-24 bg-gray-200 rounded mb-4" />
                <div className="h-6 w-3/4 bg-gray-200 rounded mb-3" />
                <div className="h-4 w-full bg-gray-200 rounded mb-2" />
                <div className="h-4 w-5/6 bg-gray-200 rounded" />
              </div>
            ))
          ) : topThree.length === 0 ? (
            <div className="col-span-3 text-gray-500">No news available.</div>
          ) : (
            topThree.map((item) => (
              <a
                key={item.id}
                href={`/public/news/${item.id}`}
                className="group bg-white border border-gray-100/50 rounded-2xl p-6 hover:shadow-lg transition-all duration-300 hover:scale-105 block"
              >
                {item.image && (
                  <div className="mb-4 overflow-hidden rounded-xl">
                    <Image src={item.image} alt={item.title} width={800} height={450} className="w-full h-40 object-cover" />
                  </div>
                )}
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-[#CB90F1]/10">
                    <span className="text-xs font-medium text-[#CB90F1]">{item.category || "News"}</span>
                  </div>
                  <div className="flex flex-col">
                    <Badge variant="secondary" className="w-fit">
                      {item.category || "News"}
                    </Badge>
                    <span className="text-xs text-gray-500 mt-1">
                      {item.news_date ? new Date(item.news_date).toLocaleDateString() : ""}
                    </span>
                  </div>
                </div>

                <h3 className="font-bold text-lg mb-2 group-hover:text-[#C174F2] transition-colors">
                  {item.title}
                </h3>

                {/* Affichage de la première phrase de la description */}
                {item.description && (
                  <p className="text-gray-600 text-sm mb-3 leading-relaxed">
                    {getFirstSentence(item.description, 120)}
                  </p>
                )}

                <div className="p-0 h-auto font-semibold text-[#C174F2] hover:text-[#CB90F1] transition-colors cursor-pointer">
                  Read More →
                </div>
              </a>
            ))
          )}
        </div>
      </div>
    </section>
  );
};
