import React, { useState, useEffect, useRef } from 'react';
import { Eye, Download, Loader2 } from 'lucide-react';
import { Button } from './ui/button';

const LazyModelCard = ({ model, onView, onDownload }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const cardRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: '50px', // Start loading 50px before entering viewport
        threshold: 0.01
      }
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => {
      if (cardRef.current) {
        observer.unobserve(cardRef.current);
      }
    };
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'success':
      case 'completed':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'processing':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'failed':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'success':
      case 'completed':
        return 'مكتمل';
      case 'processing':
        return 'جاري المعالجة';
      case 'failed':
        return 'فشل';
      default:
        return 'في الانتظار';
    }
  };

  return (
    <div
      ref={cardRef}
      className="group bg-gray-800 rounded-xl overflow-hidden border border-gray-700 hover:border-green-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-green-500/10 cursor-pointer"
      onClick={() => onView(model)}
    >
      {/* Preview Image */}
      <div className="relative aspect-square bg-gradient-to-br from-gray-700 to-gray-900 overflow-hidden">
        {isVisible ? (
          <>
            {model.preview_url || model.model_url ? (
              <>
                <img
                  src={model.preview_url || '/placeholder-3d.png'}
                  alt={model.prompt || 'نموذج 3D'}
                  className={`w-full h-full object-cover transition-all duration-500 ${
                    imageLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-110'
                  }`}
                  onLoad={() => setImageLoaded(true)}
                  loading="lazy"
                />
                {!imageLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-green-500" />
                  </div>
                )}
              </>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 mx-auto mb-2 rounded-full bg-gray-700 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-green-500" />
                  </div>
                  <p className="text-sm text-gray-400">جاري التوليد...</p>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-gray-700 animate-pulse"></div>
          </div>
        )}

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-2">
          <Button
            size="sm"
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={(e) => {
              e.stopPropagation();
              onView(model);
            }}
          >
            <Eye className="w-4 h-4 ml-1" />
            معاينة
          </Button>
          {(model.status === 'completed' || model.status === 'success') && model.model_url && (
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white"
              onClick={(e) => {
                e.stopPropagation();
                onDownload(model.task_id);
              }}
            >
              <Download className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Status Badge */}
        <div className="absolute top-2 right-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium border backdrop-blur-sm ${getStatusColor(model.status)}`}>
            {getStatusText(model.status)}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-4">
        <h3 className="text-white font-medium text-sm md:text-base mb-2 line-clamp-2 min-h-[2.5rem]">
          {model.prompt || 'نموذج 3D'}
        </h3>
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>
            {new Date(model.created_at).toLocaleDateString('ar-SA', {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            })}
          </span>
          <span className="truncate max-w-[100px]">
            {model.task_id.substring(0, 8)}...
          </span>
        </div>
      </div>
    </div>
  );
};

export default LazyModelCard;
