import { Button } from "@/components/ui/button";
import { Target, Lightbulb, Handshake, Award } from "lucide-react";
import Image from "next/image";

export const AboutSection = () => {
  return (
    <section className="py-20 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Content */}
          <div>
            <h2 className="text-4xl font-bold mb-6 leading-tight">
              An Innovation Ecosystem 
              <span className="block bg-gradient-to-r from-[#F18585] to-[#C174F2] bg-clip-text text-transparent">
                Supporting Entrepreneurs
              </span>
            </h2>
            
            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
              Our incubator supports the most promising startups 
              in their development, from idea to fundraising. 
              We believe in French and European innovation.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-[#F18585]/10 rounded-lg">
                  <Target className="h-5 w-5 text-[#F18585]" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Personalized Support</h3>
                  <p className="text-sm text-gray-600">
                    Individual mentoring adapted to your sector
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-[#CB90F1]/10 rounded-lg">
                  <Lightbulb className="h-5 w-5 text-[#CB90F1]" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Technological Innovation</h3>
                  <p className="text-sm text-gray-600">
                    Access to the latest technologies and tools
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-[#D5A8F2]/10 rounded-lg">
                  <Handshake className="h-5 w-5 text-[#D5A8F2]" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Investor Network</h3>
                  <p className="text-sm text-gray-600">
                    Direct connections with VCs and business angels
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 bg-[#F49C9C]/10 rounded-lg">
                  <Award className="h-5 w-5 text-[#F49C9C]" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Excellence Program</h3>
                  <p className="text-sm text-gray-600">
                    6-month intensive training
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <Button variant="hero" size="lg">
                Discover our program
              </Button>
              <Button variant="outline" size="lg">
                Contact us
              </Button>
            </div>
          </div>

          {/* Image */}
          <div className="relative">
            <div className="relative rounded-3xl overflow-hidden shadow-lg">
              <Image 
                src="/team-about.jpg" 
                alt="Our incubator team working together"
                width={600}
                height={400}
                className="w-full h-[400px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#CB90F1]/20 to-transparent" />
            </div>
            
            {/* Floating cards */}
            <div className="absolute -top-6 -right-6 bg-white rounded-2xl p-4 shadow-lg border border-gray-100 animate-[float_6s_ease-in-out_infinite]">
              <div className="text-2xl font-bold text-[#C174F2]">85%</div>
              <div className="text-xs text-gray-600">Success rate</div>
            </div>
            
            <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl p-4 shadow-lg border border-gray-100 animate-[float_6s_ease-in-out_infinite_2s]">
              <div className="text-2xl font-bold text-[#F18585]">€24M</div>
              <div className="text-xs text-gray-600">Raised in 2024</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};