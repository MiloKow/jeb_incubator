"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, Rocket, Users, TrendingUp } from "lucide-react";
import { ProjectCard } from "@/components/ui/project-card";
import { NewsSection } from "@/components/ui/news-section";
import { AboutSection } from "@/components/ui/about-section";
import Image from "next/image";
import { Footer } from "@/components/ui/footer";
import { motion } from "framer-motion";
import { Navbar } from "@/components/ui/navbar";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  // Données de démonstration pour les projets
  const featuredProjects = [
    {
      name: "EcoTech Solutions",
      description: "Developing sustainable technology solutions for smart cities with AI-powered waste management systems and renewable energy integration.",
      founders: ["Emma Chen", "Alex Kumar"],
      sector: "CleanTech",
      stage: "Series A",
      location: "Lyon",
      fundingRaised: "€2.5M"
    },
    {
      name: "HealthAI",
      description: "Revolutionary healthcare platform using artificial intelligence for early disease detection and personalized treatment recommendations.",
      founders: ["Sarah Martin", "David Cohen"],
      sector: "HealthTech",
      stage: "Seed",
      location: "Paris",
      fundingRaised: "€800K"
    },
    {
      name: "FinFlow",
      description: "Next-generation financial management platform for SMEs, offering automated accounting, real-time analytics, and AI-driven insights.",
      founders: ["Thomas Weber", "Marie Dupont"],
      sector: "FinTech",
      stage: "Pre-seed",
      location: "Marseille",
      fundingRaised: "€300K"
    }
  ];

  return (
    <main className="min-h-screen">
      <Navbar />
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16 sm:pt-0">
        {/* Background with image and gradient overlay */}
        <div className="absolute inset-0">
          <Image
            src="/hero_background.png"
            alt="Hero background"
            fill
            className="object-cover object-center"
            priority
          />
          <div className="absolute inset-0 gradient-hero opacity-80" />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white pt-8 sm:pt-0">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="animate-[float_6s_ease-in-out_infinite]"
          >
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-4 sm:mb-6 leading-tight">
              The Incubator That
              <span className="block bg-gradient-to-r from-white to-[#EED5FB] bg-clip-text text-transparent">
                Transforms Your Ideas
              </span>
              Into Success
            </h1>

            <p className="text-base sm:text-lg md:text-xl lg:text-2xl mb-6 sm:mb-8 max-w-3xl mx-auto text-white/90 leading-relaxed px-4">
              Discover innovative projects from our entrepreneurial ecosystem and
              join a community of startups shaping the future.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center mb-8 sm:mb-12 px-4"
          >
            <Button
              variant="hero"
              size="lg"
              onClick={() => window.location.href = '/public/projects/catalog'}
              className="group w-full sm:w-auto"
            >
              Discover Projects
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Button>

            <Button
              variant="secondary"
              size="lg"
              className="w-full sm:w-auto"
            >
              Join Our Program
            </Button>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.0 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 max-w-4xl mx-auto px-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 1.2 }}
              className="group flex flex-col items-center p-4 sm:p-6 lg:p-8 backdrop-blur-sm rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/5 hover:from-[#F18585]/20 hover:to-white/10 transition-all duration-300"
            >
              <div className="p-2 sm:p-3 rounded-full bg-gradient-to-br from-[#F18585]/20 to-[#F18585]/10 mb-3 sm:mb-4 group-hover:scale-110 transition-transform duration-300">
                <Rocket className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
              </div>
              <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-1 sm:mb-2 group-hover:scale-105 transition-transform">150+</div>
              <div className="text-white/80 font-medium text-sm sm:text-base text-center">Incubated Startups</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 1.4 }}
              className="group flex flex-col items-center p-4 sm:p-6 lg:p-8 backdrop-blur-sm rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/5 hover:from-[#CB90F1]/20 hover:to-white/10 transition-all duration-300"
            >
              <div className="p-2 sm:p-3 rounded-full bg-gradient-to-br from-[#CB90F1]/20 to-[#CB90F1]/10 mb-3 sm:mb-4 group-hover:scale-110 transition-transform duration-300">
                <Users className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
              </div>
              <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-1 sm:mb-2 group-hover:scale-105 transition-transform">500+</div>
              <div className="text-white/80 font-medium text-sm sm:text-base text-center">Entrepreneurs</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 1.6 }}
              className="group flex flex-col items-center p-4 sm:p-6 lg:p-8 backdrop-blur-sm rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/5 hover:from-[#D5A8F2]/20 hover:to-white/10 transition-all duration-300 sm:col-span-2 lg:col-span-1"
            >
              <div className="p-2 sm:p-3 rounded-full bg-gradient-to-br from-[#D5A8F2]/20 to-[#D5A8F2]/10 mb-3 sm:mb-4 group-hover:scale-110 transition-transform duration-300">
                <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
              </div>
              <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-1 sm:mb-2 group-hover:scale-105 transition-transform">€50M+</div>
              <div className="text-white/80 font-medium text-sm sm:text-base text-center">Funds Raised</div>
            </motion.div>
          </motion.div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-20 left-10 w-20 h-20 bg-[#F18585]/20 rounded-full blur-xl animate-[pulse_4s_ease-in-out_infinite]" />
        <div className="absolute bottom-20 right-10 w-32 h-32 bg-[#CB90F1]/20 rounded-full blur-xl animate-[pulse_4s_ease-in-out_infinite_1s]" />
      </section>

      {/* Featured Projects */}
      <section className="py-12 sm:py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-2xl sm:text-3xl lg:text-4xl font-bold text-center mb-8 sm:mb-12 text-[#C174F2]"
          >
            Featured Projects
          </motion.h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {featuredProjects.map((project, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <ProjectCard 
                  {...project} 
                  id={index + 1}
                  onViewDetails={(id) => {
                    router.push(`/public/projects/${id}`);
                  }}
                />
              </motion.div>
            ))}
          </div>

          {/* Bouton pour voir le catalogue complet */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="text-center mt-8 sm:mt-12"
          >
            <Button
              variant="hero"
              size="lg"
              className="group w-full sm:w-auto"
              onClick={() => window.location.href = '/public/projects/catalog'}
            >
              View Full Project Catalog
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* About Section */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        <AboutSection />
      </motion.div>

      {/* News Section */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        <NewsSection />
      </motion.div>

      <Footer />
    </main>
  );
}
