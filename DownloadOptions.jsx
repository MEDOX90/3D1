import React, { useState } from 'react';
import { Download, ChevronDown, Loader2 } from 'lucide-react';
import { Button } from './ui/button';

const DownloadOptions = ({ taskId, modelUrl }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [downloading, setDownloading] = useState(null);

  const formats = [
    { value: 'glb', label: 'GLB (الأصلي)', description: 'تنسيق GLTF ثنائي - الأسرع' },
    { value: 'obj', label: 'OBJ', description: 'تنسيق Wavefront - متوافق' },
    { value: 'fbx', label: 'FBX', description: 'تنسيق Autodesk - للمحترفين' }
  ];

  const handleDownload = async (format) => {
    if (!modelUrl || downloading) return;
    
    setDownloading(format);
    try {
      const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
      const response = await fetch(`${BACKEND_URL}/api/download/${taskId}?format=${format}`);
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `model_${taskId}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        setIsOpen(false);
      } else {
        console.error('Download failed:', response.statusText);
        alert(`فشل التحميل بصيغة ${format.toUpperCase()}`);
      }
    } catch (error) {
      console.error('Error downloading:', error);
      alert('حدث خطأ أثناء التحميل');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        {/* Quick download GLB */}
        <Button 
          onClick={() => handleDownload('glb')}
          disabled={downloading !== null}
          className="bg-green-600 hover:bg-green-700 text-white"
        >
          {downloading === 'glb' ? (
            <>
              <Loader2 className="w-4 h-4 ml-2 animate-spin" />
              جاري التحميل...
            </>
          ) : (
            <>
              <Download className="w-4 h-4 ml-2" />
              تحميل سريع (GLB)
            </>
          )}
        </Button>

        {/* Format selector */}
        <Button
          onClick={() => setIsOpen(!isOpen)}
          disabled={downloading !== null}
          variant="outline"
          className="border-gray-700 text-gray-300 hover:bg-gray-800"
        >
          صيغ أخرى
          <ChevronDown className={`w-4 h-4 mr-2 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </Button>
      </div>

      {/* Dropdown menu */}
      {isOpen && (
        <div className="absolute bottom-full left-0 mb-2 w-72 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in duration-200">
          <div className="p-2 border-b border-gray-700 bg-gray-900">
            <p className="text-sm font-medium text-white">اختر صيغة التحميل</p>
          </div>
          {formats.map((format) => (
            <button
              key={format.value}
              onClick={() => handleDownload(format.value)}
              disabled={downloading !== null}
              className="w-full px-4 py-3 text-right hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed border-b border-gray-700/50 last:border-b-0"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="text-sm font-medium text-white mb-1">
                    {format.label}
                  </div>
                  <div className="text-xs text-gray-400">
                    {format.description}
                  </div>
                </div>
                {downloading === format.value && (
                  <Loader2 className="w-4 h-4 animate-spin text-green-500" />
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default DownloadOptions;
