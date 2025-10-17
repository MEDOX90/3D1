import React from 'react';
import { Heart } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="border-t border-gray-800 bg-[#0a0a0a] mt-24">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-gray-400 text-sm flex items-center gap-2">
            صنع بـ
            <Heart className="w-4 h-4 text-red-500 fill-current" />
            في العالم العربي
          </p>
          <div className="flex gap-6 text-sm text-gray-400">
            <a href="#" className="hover:text-green-400 transition-colors">الخصوصية</a>
            <a href="#" className="hover:text-green-400 transition-colors">شروط الاستخدام</a>
            <a href="#" className="hover:text-green-400 transition-colors">الدعم</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
