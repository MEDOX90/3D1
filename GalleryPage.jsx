import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ModelViewerModal from '../components/ModelViewerModal';
import { Loader2, Download, Eye, Trash2, Grid3x3, LayoutGrid, Filter, Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '../components/ui/button';
import { useToast } from '../hooks/use-toast';

const GalleryPage = () => {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'masonry'
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest', 'oldest', 'status'
  const { toast } = useToast();

  useEffect(() => {
    fetchModels();
  }, []);

  const fetchModels = async () => {
    try {
      const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
      const response = await fetch(`${BACKEND_URL}/api/history`);
      if (response.ok) {
        const data = await response.json();
        setModels(data.models || []);
      }
    } catch (error) {
      console.error('Error fetching models:', error);
      toast({
        title: 'خطأ',
        description: 'فشل تحميل النماذج',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (taskId, e) => {
    e.stopPropagation();
    if (window.confirm('هل أنت متأكد من حذف هذا النموذج؟')) {
      try {
        const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
        const response = await fetch(`${BACKEND_URL}/api/model/${taskId}`, {
          method: 'DELETE',
        });
        
        if (response.ok) {
          setModels(models.filter(m => m.task_id !== taskId));
          toast({
            title: 'تم الحذف',
            description: 'تم حذف النموذج بنجاح',
          });
        }
      } catch (error) {
        console.error('Error deleting model:', error);
        toast({
          title: 'خطأ',
          description: 'فشل حذف النموذج',
          variant: 'destructive',
        });
      }
    }
  };

  const handleDownload = async (taskId, e) => {
    e.stopPropagation();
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
        toast({
          title: 'تم التحميل',
          description: 'تم تحميل النموذج بنجاح',
        });
      }
    } catch (error) {
      console.error('Error downloading model:', error);
      toast({
        title: 'خطأ',
        description: 'فشل تحميل النموذج',
        variant: 'destructive',
      });
    }
  };

  // Filter and sort models
  const filteredAndSortedModels = models
    .filter(model => 
      !searchQuery || model.prompt?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.created_at) - new Date(a.created_at);
      } else if (sortBy === 'oldest') {
        return new Date(a.created_at) - new Date(b.created_at);
      } else if (sortBy === 'status') {
        const statusOrder = { success: 0, completed: 0, processing: 1, failed: 2, pending: 3 };
        return (statusOrder[a.status] || 99) - (statusOrder[b.status] || 99);
      }
      return 0;
    });

  const getStatusBadge = (status) => {
    const badges = {
      success: { text: 'مكتمل', class: 'bg-green-500/20 text-green-400 border-green-500/30' },
      completed: { text: 'مكتمل', class: 'bg-green-500/20 text-green-400 border-green-500/30' },
      processing: { text: 'جاري التوليد', class: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
      failed: { text: 'فشل', class: 'bg-red-500/20 text-red-400 border-red-500/30' },
      pending: { text: 'قيد الانتظار', class: 'bg-gray-500/20 text-gray-400 border-gray-500/30' },
    };
    return badges[status] || badges.pending;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white">
        <Header />
        <div className="flex items-center justify-center py-24">
          <div className="text-center">
            <Loader2 className="w-12 h-12 animate-spin text-green-400 mx-auto mb-4" />
            <p className="text-xl text-gray-400">جاري التحميل...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <Header />
      
      <div className="container mx-auto px-4 py-12">
        {/* Hero section */}
        <div className="mb-12 text-center">
          <h1 className="text-5xl md:text-6xl font-bold mb-4">
            <span className="bg-gradient-to-r from-green-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">
              معرض النماذج
            </span>
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            استكشف جميع نماذجك ثلاثية الأبعاد في مكان واحد
          </p>
        </div>

        {/* Toolbar */}
        <div className="mb-8 space-y-4">
          {/* Search and view controls */}
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في النماذج..."
                className="w-full bg-gray-900/50 border border-gray-800 rounded-xl py-3 pr-12 pl-4 text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition-colors"
              />
            </div>

            {/* Sort dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-gray-900/50 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-green-500 transition-colors cursor-pointer"
            >
              <option value="newest">الأحدث أولاً</option>
              <option value="oldest">الأقدم أولاً</option>
              <option value="status">حسب الحالة</option>
            </select>

            {/* View mode toggle */}
            <div className="flex gap-2 bg-gray-900/50 border border-gray-800 rounded-xl p-1">
              <Button
                onClick={() => setViewMode('grid')}
                variant="ghost"
                size="sm"
                className={`${
                  viewMode === 'grid'
                    ? 'bg-green-500/20 text-green-400'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Grid3x3 className="w-4 h-4" />
              </Button>
              <Button
                onClick={() => setViewMode('masonry')}
                variant="ghost"
                size="sm"
                className={`${
                  viewMode === 'masonry'
                    ? 'bg-green-500/20 text-green-400'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Results count */}
          <div className="text-sm text-gray-400">
            عرض {filteredAndSortedModels.length} من {models.length} نموذج
          </div>
        </div>

        {/* Models gallery */}
        {filteredAndSortedModels.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-block p-6 bg-gray-900/50 rounded-full mb-4">
              <Grid3x3 className="w-12 h-12 text-gray-600" />
            </div>
            <p className="text-xl text-gray-400 mb-2">
              {models.length === 0 ? 'معرضك فارغ' : 'لا توجد نتائج'}
            </p>
            <p className="text-gray-500">
              {models.length === 0 ? 'ابدأ بإنشاء نموذجك الأول!' : 'جرب تغيير معايير البحث'}
            </p>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'
                : 'columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6'
            }
          >
            {filteredAndSortedModels.map((model) => {
              const badge = getStatusBadge(model.status);
              return (
                <div
                  key={model.task_id}
                  className={`group relative bg-gray-900/50 rounded-xl overflow-hidden border border-gray-800 hover:border-green-500/50 transition-all cursor-pointer ${
                    viewMode === 'masonry' ? 'break-inside-avoid mb-6' : ''
                  }`}
                  onClick={() => setSelectedModel(model)}
                >
                  {/* Image */}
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
                    
                    {/* Gradient overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    
                    {/* Status badge */}
                    <div className="absolute top-3 right-3">
                      <span className={`inline-flex items-center px-3 py-1 text-xs font-medium rounded-full border backdrop-blur-sm ${badge.class}`}>
                        {model.status === 'processing' && <Loader2 className="w-3 h-3 ml-1 animate-spin" />}
                        {badge.text}
                      </span>
                    </div>
                    
                    {/* Action buttons on hover */}
                    <div className="absolute inset-0 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700 text-white"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedModel(model);
                        }}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {(model.status === 'completed' || model.status === 'success') && model.model_url && (
                        <Button
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                          onClick={(e) => handleDownload(model.task_id, e)}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        className="bg-red-600 hover:bg-red-700 text-white"
                        onClick={(e) => handleDelete(model.task_id, e)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    {/* Text info */}
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <p className="text-white font-medium line-clamp-2 text-sm mb-1">
                        {model.prompt || 'نموذج 3D'}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(model.created_at).toLocaleDateString('ar-SA', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Footer />

      {/* Model viewer modal */}
      {selectedModel && (
        <ModelViewerModal
          model={selectedModel}
          onClose={() => setSelectedModel(null)}
        />
      )}
    </div>
  );
};

export default GalleryPage;
