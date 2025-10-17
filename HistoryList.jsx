import React, { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Download, Eye, Loader2 } from 'lucide-react';

const HistoryList = () => {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
      const response = await fetch(`${BACKEND_URL}/api/history`);
      if (response.ok) {
        const data = await response.json();
        setModels(data.models || []);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (taskId) => {
    try {
      const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
      const response = await fetch(`${BACKEND_URL}/api/download/${taskId}`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `model_${taskId}.glb`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Error downloading model:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-green-400" />
      </div>
    );
  }

  if (models.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-xl">لا توجد نماذج بعد</p>
        <p className="mt-2">ابدأ بإنشاء نموذجك الأول!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {models.map((model) => (
        <Card key={model.id} className="bg-gray-900/50 border-gray-800 overflow-hidden hover:border-green-500/50 transition-all">
          <div className="relative aspect-square bg-gray-800">
            {model.preview_url ? (
              <img 
                src={model.preview_url} 
                alt={model.prompt || 'نموذج 3D'}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center w-full h-full">
                <Loader2 className="w-12 h-12 animate-spin text-green-400" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <p className="text-white font-medium line-clamp-2">{model.prompt || 'نموذج 3D'}</p>
              <span className={`inline-block mt-2 px-2 py-1 text-xs rounded ${
                model.status === 'completed' || model.status === 'success' 
                  ? 'bg-green-500/20 text-green-400' 
                  : model.status === 'processing'
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'bg-gray-500/20 text-gray-400'
              }`}>
                {model.status === 'completed' || model.status === 'success' ? 'مكتمل' : 
                 model.status === 'processing' ? 'جاري التوليد' : 'قيد الانتظار'}
              </span>
            </div>
          </div>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">
                {new Date(model.created_at).toLocaleDateString('ar-SA')}
              </span>
              <div className="flex gap-2">
                {(model.status === 'completed' || model.status === 'success') && model.model_url && (
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="text-green-400 hover:text-green-300"
                    onClick={() => handleDownload(model.task_id)}
                  >
                    <Download className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default HistoryList;
