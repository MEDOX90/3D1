import React, { useEffect, useState, useCallback } from 'react';
import { X, RotateCcw, Maximize2, Minimize2, Info } from 'lucide-react';
import { Button } from './ui/button';
import DownloadOptions from './DownloadOptions';

const ModelViewerModal = ({ model, onClose }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [modelInfo, setModelInfo] = useState(null);

  useEffect(() => {
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  // Load model info
  useEffect(() => {
    const loadModelInfo = async () => {
      if (!model.model_url) return;
      
      try {
        const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
        const response = await fetch(`${BACKEND_URL}/api/model/${model.task_id}/info`);
        if (response.ok) {
          const info = await response.json();
          setModelInfo(info);
        }
      } catch (error) {
        console.error('Error loading model info:', error);
      }
    };
    
    loadModelInfo();
  }, [model.task_id, model.model_url]);

  const handleModelLoad = useCallback(() => {
    setIsLoading(false);
  }, []);

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={handleBackdropClick}
    >
      <div className={`relative w-full bg-gray-900 rounded-2xl shadow-2xl border border-gray-800 overflow-hidden animate-in zoom-in duration-200 transition-all ${
        isFullscreen ? 'max-w-[95vw] h-[95vh]' : 'max-w-5xl'
      }`}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-gray-800 bg-gray-900/80 backdrop-blur-sm">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg md:text-2xl font-bold text-white mb-1 truncate">{model.prompt || 'نموذج 3D'}</h2>
            <p className="text-xs md:text-sm text-gray-400">
              تم الإنشاء في {new Date(model.created_at).toLocaleDateString('ar-SA', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
            {modelInfo && (
              <p className="text-xs text-gray-500 mt-1">
                {modelInfo.file_size_mb} MB • {modelInfo.vertices?.toLocaleString()} رؤوس
              </p>
            )}
          </div>
          <div className="flex gap-2 mr-4">
            {modelInfo && (
              <Button 
                variant="ghost" 
                size="sm"
                className="text-gray-400 hover:text-white hidden md:flex"
                onClick={() => setShowInfo(!showInfo)}
              >
                <Info className="w-5 h-5" />
              </Button>
            )}
            <Button 
              variant="ghost" 
              size="sm"
              className="text-gray-400 hover:text-white hidden md:flex"
              onClick={toggleFullscreen}
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              className="text-gray-400 hover:text-white"
              onClick={onClose}
            >
              <X className="w-5 h-5 md:w-6 md:h-6" />
            </Button>
          </div>
        </div>

        {/* 3D Viewer */}
        <div className={`relative bg-gradient-to-b from-gray-800 to-gray-900 ${
          isFullscreen ? 'h-[calc(95vh-180px)]' : 'h-[50vh] md:h-[60vh]'
        }`}>
          {model.model_url ? (
            <>
              <model-viewer
                src={model.model_url}
                alt={model.prompt || 'نموذج 3D'}
                auto-rotate
                camera-controls
                shadow-intensity="1"
                environment-image="neutral"
                exposure="1"
                shadow-softness="0.5"
                loading="eager"
                reveal="auto"
                style={{ width: '100%', height: '100%' }}
                className="w-full h-full"
                onLoad={handleModelLoad}
              >
                <div slot="progress-bar" className="absolute inset-0 flex items-center justify-center bg-gray-900/50">
                  <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mb-4"></div>
                    <p className="text-white text-sm md:text-base">جاري تحميل النموذج...</p>
                    <p className="text-gray-400 text-xs mt-1">قد يستغرق بضع ثوانٍ</p>
                  </div>
                </div>
              </model-viewer>
              
              {/* Loading overlay */}
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-900/50 backdrop-blur-sm">
                  <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mb-4"></div>
                    <p className="text-white text-sm md:text-base">جاري تحميل النموذج...</p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mb-4"></div>
                <p className="text-white text-base md:text-lg">النموذج قيد التوليد...</p>
                <p className="text-gray-400 text-xs md:text-sm mt-2">يرجى الانتظار</p>
              </div>
            </div>
          )}
          
          {/* Controls overlay */}
          {model.model_url && !isLoading && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-gray-900/90 backdrop-blur-sm rounded-lg px-3 py-2 border border-gray-700 hidden md:block">
              <p className="text-xs text-gray-400 text-center whitespace-nowrap">
                <RotateCcw className="w-3 h-3 inline ml-1" />
                اسحب للتدوير • قرص للتكبير • اضغط بزر الماوس الأيمن للتحريك
              </p>
            </div>
          )}
          
          {/* Model Info Panel */}
          {showInfo && modelInfo && (
            <div className="absolute top-4 left-4 bg-gray-900/95 backdrop-blur-sm rounded-lg p-4 border border-gray-700 max-w-xs">
              <h3 className="text-sm font-bold text-white mb-3">معلومات النموذج</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-400">الحجم:</span>
                  <span className="text-white">{modelInfo.file_size_mb} MB</span>
                </div>
                {modelInfo.vertices && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">الرؤوس:</span>
                    <span className="text-white">{modelInfo.vertices.toLocaleString()}</span>
                  </div>
                )}
                {modelInfo.faces && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">الوجوه:</span>
                    <span className="text-white">{modelInfo.faces.toLocaleString()}</span>
                  </div>
                )}
                {modelInfo.area && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">المساحة:</span>
                    <span className="text-white">{modelInfo.area.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 md:gap-0 p-4 md:p-6 border-t border-gray-800 bg-gray-900/80 backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-3 md:gap-4 text-xs md:text-sm text-gray-400">
            <div>
              <span className="font-medium text-gray-300">الحالة:</span>{' '}
              <span className={`${
                model.status === 'completed' || model.status === 'success' 
                  ? 'text-green-400' 
                  : model.status === 'processing'
                  ? 'text-blue-400'
                  : 'text-red-400'
              }`}>
                {model.status === 'completed' || model.status === 'success' ? 'مكتمل' : 
                 model.status === 'processing' ? 'جاري التوليد' : 'فشل'}
              </span>
            </div>
            <div className="hidden md:block">
              <span className="font-medium text-gray-300">المعرف:</span> {model.task_id.substring(0, 8)}...
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row gap-2 md:gap-3">
            {(model.status === 'completed' || model.status === 'success') && model.model_url && (
              <DownloadOptions taskId={model.task_id} modelUrl={model.model_url} />
            )}
            <Button 
              onClick={onClose}
              variant="outline"
              className="border-gray-700 text-gray-300 hover:bg-gray-800 w-full md:w-auto"
            >
              إغلاق
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModelViewerModal;
