import React, { useState, memo, useCallback } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Download, Eye, Trash2, Edit2, Loader2 } from 'lucide-react';

const ModelCard = memo(({ model, onDelete, onView, onEdit }) => {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = useCallback(async () => {
    if (window.confirm('هل أنت متأكد من حذف هذا النموذج؟')) {
      setIsDeleting(true);
      await onDelete(model.task_id);
      setIsDeleting(false);
    }
  }, [onDelete, model.task_id]);

  const handleDownload = useCallback(async () => {
    try {
      const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
      const response = await fetch(`${BACKEND_URL}/api/download/${model.task_id}`);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `model_${model.task_id}.glb`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Error downloading model:', error);
    }
  }, [model.task_id]);

  const getStatusColor = useCallback(() => {
    switch (model.status) {
      case 'completed':
      case 'success':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'processing':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'failed':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  }, [model.status]);

  const getStatusText = useCallback(() => {
    switch (model.status) {
      case 'completed':
      case 'success':
        return 'مكتمل';
      case 'processing':
        return 'جاري التوليد';
      case 'failed':
        return 'فشل';
      default:
        return 'قيد الانتظار';
    }
  }, [model.status]);

  return (
    <Card className="bg-gray-900/50 border-gray-800 overflow-hidden hover:border-green-500/50 transition-all group">
      <div className="relative aspect-square bg-gray-800 overflow-hidden">
        {model.preview_url ? (
          <img 
            src={model.preview_url} 
            alt={model.prompt || 'نموذج 3D'}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full">
            <Loader2 className="w-12 h-12 animate-spin text-green-400" />
          </div>
        )}
        
        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
        
        {/* Quick actions overlay */}
        <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button 
            size="sm" 
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={() => onView(model)}
          >
            <Eye className="w-4 h-4 ml-2" />
            معاينة
          </Button>
          {(model.status === 'completed' || model.status === 'success') && model.model_url && (
            <Button 
              size="sm" 
              className="bg-blue-600 hover:bg-blue-700 text-white"
              onClick={handleDownload}
            >
              <Download className="w-4 h-4" />
            </Button>
          )}
        </div>
        
        {/* Status badge */}
        <div className="absolute top-3 right-3">
          <span className={`inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border backdrop-blur-sm ${getStatusColor()}`}>
            {model.status === 'processing' && <Loader2 className="w-3 h-3 ml-1 animate-spin" />}
            {getStatusText()}
          </span>
        </div>
        
        {/* Delete button */}
        <div className="absolute top-3 left-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button 
            size="sm" 
            variant="ghost" 
            className="bg-red-500/20 hover:bg-red-500/40 text-red-400 backdrop-blur-sm"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          </Button>
        </div>
        
        {/* Text overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <p className="text-white font-medium line-clamp-2 text-sm mb-2">{model.prompt || 'نموذج 3D'}</p>
          <div className="flex items-center justify-between text-xs text-gray-300">
            <span>{new Date(model.created_at).toLocaleDateString('ar-SA', { 
              year: 'numeric', 
              month: 'short', 
              day: 'numeric' 
            })}</span>
            <span>{new Date(model.created_at).toLocaleTimeString('ar-SA', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}</span>
          </div>
        </div>
      </div>
      
      {/* Card actions */}
      <CardContent className="p-3 bg-gray-900/80 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2">
          <Button 
            size="sm" 
            variant="ghost" 
            className="text-gray-400 hover:text-green-400 flex-1"
            onClick={() => onEdit(model)}
          >
            <Edit2 className="w-3 h-3 ml-1" />
            تعديل
          </Button>
          
          {(model.status === 'completed' || model.status === 'success') && model.model_url && (
            <Button 
              size="sm" 
              variant="ghost" 
              className="text-gray-400 hover:text-blue-400 flex-1"
              onClick={handleDownload}
            >
              <Download className="w-3 h-3 ml-1" />
              تحميل
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
});

ModelCard.displayName = 'ModelCard';

export default ModelCard;
