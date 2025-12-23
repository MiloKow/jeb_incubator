"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Mail, Users, Target, Heart, Lightbulb } from "lucide-react";

const teamMembers = [
  {
    name: "Javier Barrera",
    role: "Head Manager - JEB",
    description: "Leading JEB Incubator with strategic vision and operational excellence, Javier drives our mission forward.",
    email: "javier.barrera@jeb-incubator.com"
  },
  {
    name: "Bylel Jourdin",
    role: "Lead Developer",
    description: "Technical expert and development leader, Bylel oversees our platform architecture and innovation.",
    email: "bylel.jourdin@jeb-incubator.com"
  },
  {
    name: "Markus Kohler",
    role: "Deputy Manager",
    description: "Supporting management operations and strategic initiatives, Markus ensures smooth execution of our programs.",
    email: "markus.kohler@jeb-incubator.com"
  },
  {
    name: "Elena Enka",
    role: "JEB Special Manager of your Joy",
    description: "Bringing positivity and exceptional experience to our community, Elena ensures everyone feels welcome and supported.",
    email: "elena.enka@jeb-incubator.com"
  }
];

const values = [
  {
    icon: Target,
    title: "Excellence",
    description: "We aim for excellence in everything we do, from supporting our startups to the quality of our services."
  },
  {
    icon: Heart,
    title: "Passion",
    description: "Our passion for innovation and entrepreneurship drives us to give our best every day."
  },
  {
    icon: Users,
    title: "Collaboration",
    description: "We believe in the power of collective work and encourage collaboration among all our stakeholders."
  },
  {
    icon: Lightbulb,
    title: "Innovation",
    description: "Innovation is at the heart of our DNA. We support disruptive ideas that change the world."
  }
];

const stats = [
  { number: "50+", label: "Startups supported" },
  { number: "€24M", label: "Fundraising facilitated" },
  { number: "85%", label: "Success rate" },
  { number: "200+", label: "Partner investors" }
];

export default function PublicAboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-purple-50">
      {/* Hero Section */}
      <section className="pt-24 pb-12 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold mb-6 leading-tight">
            About 
            <span className="block bg-gradient-to-r from-[#F18585] to-[#C174F2] bg-clip-text text-transparent">
              JEB Incubator
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed max-w-3xl mx-auto">
            We are a startup incubator passionate about innovation and entrepreneurship. 
            Our mission is to support the most promising entrepreneurs in their business creation journey.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            {stats.map((stat, index) => (
              <div key={index} className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-lg border border-gray-100">
                <div className="text-2xl font-bold text-[#C174F2]">{stat.number}</div>
                <div className="text-sm text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">
              Our Mission & Vision
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              We are building tomorrow&apos;s innovation ecosystem by supporting today&apos;s entrepreneurs 
              in achieving their most ambitious projects.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-12">
            <Card className="p-8 border-0 shadow-lg bg-gradient-to-br from-[#F18585]/5 to-[#C174F2]/5">
              <CardContent className="p-0">
                <div className="mb-6">
                  <div className="p-3 bg-[#F18585]/10 rounded-lg w-fit">
                    <Target className="h-8 w-8 text-[#F18585]" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold mb-4">Our Mission</h3>
                <p className="text-gray-600 leading-relaxed">
                  Support and accelerate the development of the most promising startups by providing them 
                  with the resources, expertise and network needed to transform their innovative ideas into 
                  prosperous and sustainable businesses.
                </p>
              </CardContent>
            </Card>

            <Card className="p-8 border-0 shadow-lg bg-gradient-to-br from-[#C174F2]/5 to-[#F18585]/5">
              <CardContent className="p-0">
                <div className="mb-6">
                  <div className="p-3 bg-[#C174F2]/10 rounded-lg w-fit">
                    <Lightbulb className="h-8 w-8 text-[#C174F2]" />
                  </div>
                </div>
                <h3 className="text-2xl font-bold mb-4">Our Vision</h3>
                <p className="text-gray-600 leading-relaxed">
                  Become the reference incubator in Europe, recognized for its excellence in supporting 
                  entrepreneurs and its ability to create a sustainable innovation ecosystem that generates a 
                  positive impact on society and the economy.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 px-6 bg-gradient-to-br from-gray-50 to-purple-50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">
              Our Values
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              These values guide each of our actions and define the spirit of JEB Incubator.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <Card key={index} className="p-6 border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-0 text-center">
                  <div className="mb-4">
                    <div className="p-3 bg-gradient-to-br from-[#F18585]/10 to-[#C174F2]/10 rounded-full w-fit mx-auto">
                      <value.icon className="h-8 w-8 text-[#C174F2]" />
                    </div>
                  </div>
                  <h3 className="text-xl font-bold mb-3">{value.title}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{value.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">
              Our Team
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Meet the passionate individuals who make JEB Incubator a place of excellence and innovation.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {teamMembers.map((member, index) => (
              <Card key={index} className="group border-0 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden">
                <CardContent className="p-0">
                  {/* Avatar placeholder avec initiales */}
                  <div className="relative h-64 bg-gradient-to-br from-[#F18585]/20 via-[#C174F2]/20 to-[#D5A8F2]/20 flex items-center justify-center">
                    <div className="w-24 h-24 bg-gradient-to-br from-[#F18585] to-[#C174F2] rounded-full flex items-center justify-center">
                      <span className="text-2xl font-bold text-white">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </div>
                  
                  <div className="p-6">
                    <h3 className="text-xl font-bold mb-1">{member.name}</h3>
                    <Badge variant="secondary" className="mb-3 bg-[#C174F2]/10 text-[#C174F2] hover:bg-[#C174F2]/20">
                      {member.role}
                    </Badge>
                    <p className="text-gray-600 text-sm mb-4 leading-relaxed">
                      {member.description}
                    </p>
                    
                    <Separator className="my-4" />
                    
                    <div className="flex justify-center">
                      <a 
                        href={`mailto:${member.email}`}
                        className="p-2 bg-gray-100 hover:bg-[#F18585]/10 rounded-lg transition-colors group/icon"
                      >
                        <Mail className="h-4 w-4 text-gray-600 group-hover/icon:text-[#F18585]" />
                      </a>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-20 px-6 bg-gradient-to-br from-[#F18585]/5 via-[#C174F2]/5 to-[#D5A8F2]/5">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6">
            Ready to join the adventure?
          </h2>
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
            Whether you are an entrepreneur, investor or partner, we would be delighted to discuss 
            your projects with you and see how we can collaborate.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a 
              href="mailto:contact@jebincubator.com"
              className="inline-flex items-center justify-center px-8 py-3 bg-gradient-to-r from-[#F18585] to-[#C174F2] text-white font-semibold rounded-lg hover:shadow-lg transition-all duration-300"
            >
              <Mail className="w-5 h-5 mr-2" />
              Contact us
            </a>
            <a 
              href="/register"
              className="inline-flex items-center justify-center px-8 py-3 border-2 border-[#C174F2] text-[#C174F2] font-semibold rounded-lg hover:bg-[#C174F2] hover:text-white transition-all duration-300"
            >
              Join the platform
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}