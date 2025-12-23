import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Mail, 
  Phone, 
  MapPin, 
  Linkedin, 
  Twitter, 
  Instagram,
  Send
} from "lucide-react";

export const Footer = () => {
  return (
    <footer className="bg-gradient-to-br from-[#F18585]/5 to-[#C174F2]/10">
      <div className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* Company Info */}
          <div className="lg:col-span-2">
            <h3 className="text-2xl font-bold mb-4 bg-gradient-to-r from-[#F18585] to-[#C174F2] bg-clip-text text-transparent">
              Innovation Hub
            </h3>
            <p className="text-gray-600 mb-6 leading-relaxed">
              We support entrepreneurs in creating and developing 
              innovative startups that transform our society.
            </p>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-[#F18585]/10">
                  <MapPin className="h-4 w-4 text-[#F18585]" />
                </div>
                <span className="text-sm text-gray-600">123 Innovation Avenue, Lyon</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-[#CB90F1]/10">
                  <Phone className="h-4 w-4 text-[#CB90F1]" />
                </div>
                <span className="text-sm text-gray-600">+33 1 42 00 00 00</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-[#D5A8F2]/10">
                  <Mail className="h-4 w-4 text-[#D5A8F2]" />
                </div>
                <span className="text-sm text-gray-600">contact@innovation-hub.fr</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-4 text-[#F18585]">Quick Links</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-gray-600 hover:text-[#F18585] transition-colors text-sm">Our Projects</a></li>
              <li><a href="#" className="text-gray-600 hover:text-[#F18585] transition-colors text-sm">Program</a></li>
              <li><a href="#" className="text-gray-600 hover:text-[#F18585] transition-colors text-sm">Events</a></li>
              <li><a href="#" className="text-gray-600 hover:text-[#F18585] transition-colors text-sm">News</a></li>
              <li><a href="#" className="text-gray-600 hover:text-[#F18585] transition-colors text-sm">About</a></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-semibold mb-4 text-[#CB90F1]">Newsletter</h4>
            <p className="text-gray-600 text-sm mb-4">
              Stay informed about our latest news and events
            </p>
            <div className="flex flex-col gap-2">
              <Input 
                type="email" 
                placeholder="Your email"
                className="bg-white border-gray-200 text-gray-600 placeholder:text-gray-400 focus:border-[#C174F2]"
              />
              <Button 
                variant="hero"
                className="bg-gradient-to-r from-[#F18585] to-[#C174F2] hover:opacity-90"
              >
                <Send className="h-4 w-4 mr-2" />
                Subscribe
              </Button>
            </div>
          </div>
        </div>

        {/* Social & Copyright */}
        <div className="pt-8 border-t border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex gap-4">
              <a href="#" className="p-2 bg-[#F18585]/10 rounded-lg hover:bg-[#F18585]/20 transition-colors">
                <Linkedin className="h-4 w-4 text-[#F18585]" />
              </a>
              <a href="#" className="p-2 bg-[#CB90F1]/10 rounded-lg hover:bg-[#CB90F1]/20 transition-colors">
                <Twitter className="h-4 w-4 text-[#CB90F1]" />
              </a>
              <a href="#" className="p-2 bg-[#D5A8F2]/10 rounded-lg hover:bg-[#D5A8F2]/20 transition-colors">
                <Instagram className="h-4 w-4 text-[#D5A8F2]" />
              </a>
            </div>
            <p className="text-gray-500 text-sm">
              © 2024 Innovation Hub. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};