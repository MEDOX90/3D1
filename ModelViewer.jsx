import React, { useEffect, useRef, useState } from 'react';
import { Button } from './ui/button';
import { Download } from 'lucide-react';

const ModelViewer = ({ modelUrl }) => {
  const viewerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = modelUrl;
    link.download = 'model.glb';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl p-8 border border-gray-800">
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl overflow-hidden relative">
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-black/30">
            <div className="w-56 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-3 text-sm text-gray-300">جاري تحميل النموذج {Math.round(progress)}%</p>
          </div>
        )}
        <model-viewer
          ref={viewerRef}
          src={modelUrl}
          alt="Generated 3D Model"
          auto-rotate
          camera-controls
          ar-status="not-presenting"
          reveal="auto"
          loading="eager"
          poster="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1200' height='600'%3E%3Crect width='100%25' height='100%25' fill='%231a1a1a'/%3E%3C/svg%3E"
          style={{
            width: '100%',
            height: '500px',
            backgroundColor: '#1a1a1a'
          }}
          exposure="1"
          shadow-intensity="1"
          onLoad={() => { setLoading(false); setProgress(100); }}
          onProgress={(e) => {
            // model-viewer fires progress with detail.totalProgress [0..1]
            const p = e.detail?.totalProgress != null ? e.detail.totalProgress * 100 : 0;
            setProgress(Math.max(5, Math.min(99, p)));
          }}
        ></model-viewer>
      </div>
      
      <div className="mt-6 flex justify-center gap-4">
        <Button
          onClick={handleDownload}
          className="bg-green-500 hover:bg-green-600 text-white"
        >
          <Download className="w-4 h-4 ml-2" />
          تحميل النموذج
        </Button>
      </div>
    </div>
  );
};

export default ModelViewer;
