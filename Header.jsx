import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, Grid3x3, History, Home } from 'lucide-react';
import { Button } from './ui/button';

const Header = () => {
  const location = useLocation();

  return (
    <header className="border-b border-gray-800 bg-[#0a0a0a]/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <Sparkles className="w-8 h-8 text-green-400 group-hover:rotate-12 transition-transform" />
            <span className="text-2xl font-bold bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">
              Hitem3D
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-2">
            <Link to="/">
              <Button
                variant="ghost"
                className={`gap-2 ${
                  location.pathname === '/' 
                    ? 'text-green-400 bg-green-500/10' 
                    : 'text-gray-300 hover:text-green-400'
                }`}
              >
                <Home className="w-4 h-4" />
                إنشاء
              </Button>
            </Link>
            
            <Link to="/history">
              <Button
                variant="ghost"
                className={`gap-2 ${
                  location.pathname === '/history' 
                    ? 'text-green-400 bg-green-500/10' 
                    : 'text-gray-300 hover:text-green-400'
                }`}
              >
                <History className="w-4 h-4" />
                السجل
              </Button>
            </Link>
            
            <Link to="/gallery">
              <Button
                variant="ghost"
                className={`gap-2 ${
                  location.pathname === '/gallery' 
                    ? 'text-green-400 bg-green-500/10' 
                    : 'text-gray-300 hover:text-green-400'
                }`}
              >
                <Grid3x3 className="w-4 h-4" />
                المعرض
              </Button>
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 bg-gray-900/50 px-3 py-2 rounded-lg border border-gray-800">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-gray-400 text-sm">مجاني دائماً</span>
            </div>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="md:hidden flex items-center justify-center gap-2 mt-4 pt-4 border-t border-gray-800">
          <Link to="/" className="flex-1">
            <Button
              variant="ghost"
              size="sm"
              className={`w-full gap-1 ${
                location.pathname === '/' 
                  ? 'text-green-400 bg-green-500/10' 
                  : 'text-gray-300'
              }`}
            >
              <Home className="w-4 h-4" />
              إنشاء
            </Button>
          </Link>
          
          <Link to="/history" className="flex-1">
            <Button
              variant="ghost"
              size="sm"
              className={`w-full gap-1 ${
                location.pathname === '/history' 
                  ? 'text-green-400 bg-green-500/10' 
                  : 'text-gray-300'
              }`}
            >
              <History className="w-4 h-4" />
              السجل
            </Button>
          </Link>
          
          <Link to="/gallery" className="flex-1">
            <Button
              variant="ghost"
              size="sm"
              className={`w-full gap-1 ${
                location.pathname === '/gallery' 
                  ? 'text-green-400 bg-green-500/10' 
                  : 'text-gray-300'
              }`}
            >
              <Grid3x3 className="w-4 h-4" />
              المعرض
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
};

export default Header;
