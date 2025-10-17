import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import LazyModelCard from '../components/LazyModelCard';
import ModelViewerModal from '../components/ModelViewerModal';
import SearchAndFilter from '../components/SearchAndFilter';
import { SkeletonGrid } from '../components/SkeletonCard';
import { Loader2, Inbox, TrendingUp, CheckCircle, Clock, XCircle, RefreshCw } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import { api } from '../utils/optimizedApi';
import { debounce } from '../utils/performance';

const OptimizedHistoryPage = () => {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedModel, setSelectedModel] = useState(null);
  const [stats, setStats] = useState(null);
  const [downloadProgress, setDownloadProgress] = useState({}); // taskId -> percent
  const downloadControllers = useRef(new Map());
  const { toast } = useToast();

  // Fetch history on mount
  useEffect(() => {
    fetchHistory();
    fetchStats();
  }, []);

  const fetchHistory = async (useCache = true) => {
    try {
      setLoading(true);
      const data = await api.getHistory(100, 0, useCache);
      setModels(data.models || []);
    } catch (error) {
      console.error('Error fetching history:', error);
      toast({
        title: 'خطأ',
        description: 'فشل تحميل السجل',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async (useCache = true) => {
    try {
      const data = await api.getStatistics(useCache);
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchHistory(false),
      fetchStats(false)
    ]);
    setRefreshing(false);
    toast({
      title: 'تم التحديث',
      description: 'تم تحديث السجل بنجاح',
    });
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا النموذج؟')) return;

    try {
      await api.deleteModel(taskId);
      setModels(models.filter(m => m.task_id !== taskId));
      fetchStats(false);
      toast({
        title: 'تم الحذف',
        description: 'تم حذف النموذج بنجاح',
      });
    } catch (error) {
      console.error('Error deleting model:', error);
      toast({
        title: 'خطأ',
        description: 'فشل حذف النموذج',
        variant: 'destructive',
      });
    }
  };

  const handleDownload = useCallback(async (taskId) => {
    try {
      if (downloadControllers.current.has(taskId)) {
        // Already downloading
        return;
      }
      const controller = new AbortController();
      downloadControllers.current.set(taskId, controller);
      setDownloadProgress((p) => ({ ...p, [taskId]: 0 }));

      const blob = await api.downloadModel(taskId, 'glb', (p) => {
        setDownloadProgress((prev) => ({ ...prev, [taskId]: p }));
      }, controller.signal);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `model_${taskId}.glb`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setDownloadProgress((prev) => ({ ...prev, [taskId]: 100 }));
      toast({
        title: 'تم التحميل',
        description: 'تم تحميل النموذج بنجاح',
      });
    } catch (error) {
      console.error('Error downloading:', error);
      toast({
        title: 'خطأ',
        description: 'فشل تحميل النموذج',
        variant: 'destructive',
      });
    }
    finally {
      downloadControllers.current.delete(taskId);
      setTimeout(() => setDownloadProgress((prev) => {
        const { [taskId]: _, ...rest } = prev;
        return rest;
      }), 1500);
    }
  }, [toast]);

  const cancelDownload = useCallback((taskId) => {
    const controller = downloadControllers.current.get(taskId);
    if (controller) {
      controller.abort();
      downloadControllers.current.delete(taskId);
      setDownloadProgress((prev) => {
        const { [taskId]: _, ...rest } = prev;
        return rest;
      });
      toast({ title: 'تم الإلغاء', description: 'تم إلغاء التحميل.' });
    }
  }, [toast]);

  // Debounced search
  const debouncedSearch = useMemo(
    () => debounce(async (query, status) => {
      if (!query && status === 'all') {
        fetchHistory();
        return;
      }

      try {
        const data = await api.searchModels(query, status !== 'all' ? status : null);
        setModels(data.models || []);
      } catch (error) {
        console.error('Error searching:', error);
      }
    }, 500),
    []
  );

  // Update search when query or filter changes
  useEffect(() => {
    debouncedSearch(searchQuery, statusFilter);
  }, [searchQuery, statusFilter, debouncedSearch]);

  // Filter models (client-side backup)
  const filteredModels = useMemo(() => {
    let filtered = models;

    if (searchQuery && !debouncedSearch) {
      filtered = filtered.filter(model =>
        model.prompt?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter && statusFilter !== 'all') {
      filtered = filtered.filter(model => model.status === statusFilter);
    }

    return filtered;
  }, [models, searchQuery, statusFilter, debouncedSearch]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black text-white">
      <Header />

      <main className="container mx-auto px-4 py-8 md:py-12">
        {/* Page Header */}
        <div className="mb-8 md:mb-12">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">
                سجل النماذج
              </h1>
              <p className="text-gray-400 text-sm md:text-base">
                جميع النماذج التي تم إنشاؤها مسبقاً
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="text-sm">تحديث</span>
            </button>
          </div>

          {/* Statistics */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 mb-6">
              <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <TrendingUp className="w-5 h-5 text-blue-400" />
                </div>
                <p className="text-2xl md:text-3xl font-bold text-white">{stats.total}</p>
                <p className="text-xs md:text-sm text-gray-400">المجموع</p>
              </div>
              <div className="bg-gray-800 rounded-lg p-4 border border-green-500/30">
                <div className="flex items-center justify-between mb-2">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
                <p className="text-2xl md:text-3xl font-bold text-green-400">{stats.completed}</p>
                <p className="text-xs md:text-sm text-gray-400">مكتملة</p>
              </div>
              <div className="bg-gray-800 rounded-lg p-4 border border-blue-500/30">
                <div className="flex items-center justify-between mb-2">
                  <Clock className="w-5 h-5 text-blue-400" />
                </div>
                <p className="text-2xl md:text-3xl font-bold text-blue-400">{stats.processing}</p>
                <p className="text-xs md:text-sm text-gray-400">جاري المعالجة</p>
              </div>
              <div className="bg-gray-800 rounded-lg p-4 border border-red-500/30">
                <div className="flex items-center justify-between mb-2">
                  <XCircle className="w-5 h-5 text-red-400" />
                </div>
                <p className="text-2xl md:text-3xl font-bold text-red-400">{stats.failed}</p>
                <p className="text-xs md:text-sm text-gray-400">فاشلة</p>
              </div>
              <div className="col-span-2 md:col-span-1 bg-gray-800 rounded-lg p-4 border border-purple-500/30">
                <div className="flex items-center justify-between mb-2">
                  <TrendingUp className="w-5 h-5 text-purple-400" />
                </div>
                <p className="text-2xl md:text-3xl font-bold text-purple-400">{stats.recent_week}</p>
                <p className="text-xs md:text-sm text-gray-400">هذا الأسبوع</p>
              </div>
            </div>
          )}

          {/* Search and Filter */}
          <SearchAndFilter
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
          />
        </div>

        {/* Models Grid */}
        {loading ? (
          <SkeletonGrid count={8} />
        ) : filteredModels.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
            {filteredModels.map((model) => (
              <LazyModelCard
                key={model.task_id}
                model={model}
                onView={setSelectedModel}
                onDownload={handleDownload}
              />
              {downloadProgress[model.task_id] != null && (
                <div className="mt-2 bg-gray-800 rounded-lg p-3 border border-gray-700">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-gray-300">جاري التحميل...</span>
                    <button
                      onClick={() => cancelDownload(model.task_id)}
                      className="text-xs text-red-400 hover:text-red-300"
                    >إلغاء</button>
                  </div>
                  <div className="w-full h-2 bg-gray-700 rounded overflow-hidden">
                    <div
                      className="h-full bg-green-500 transition-all"
                      style={{ width: `${Math.round(downloadProgress[model.task_id])}%` }}
                    />
                  </div>
                </div>
              )}
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 md:py-24">
            <Inbox className="w-16 h-16 md:w-20 md:h-20 text-gray-600 mb-4" />
            <h3 className="text-xl md:text-2xl font-bold text-gray-400 mb-2">
              لا توجد نماذج
            </h3>
            <p className="text-gray-500 text-center text-sm md:text-base">
              {searchQuery || statusFilter !== 'all'
                ? 'لم يتم العثور على نتائج مطابقة للبحث'
                : 'ابدأ بإنشاء نموذجك الأول'}
            </p>
          </div>
        )}
      </main>

      <Footer />

      {/* Model Viewer Modal */}
      {selectedModel && (
        <ModelViewerModal
          model={selectedModel}
          onClose={() => setSelectedModel(null)}
        />
      )}
    </div>
  );
};

export default OptimizedHistoryPage;
