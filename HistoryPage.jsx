import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ModelCard from '../components/ModelCard';
import ModelViewerModal from '../components/ModelViewerModal';
import SearchAndFilter from '../components/SearchAndFilter';
import { Loader2, Inbox, TrendingUp, CheckCircle, Clock, XCircle } from 'lucide-react';
import { useToast } from '../hooks/use-toast';

const HistoryPage = () => {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedModel, setSelectedModel] = useState(null);
  const [stats, setStats] = useState(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchHistory();
    fetchStats();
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
      toast({
        title: 'خطأ',
        description: 'فشل تحميل السجل',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
      const response = await fetch(`${BACKEND_URL}/api/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleDelete = async (taskId) => {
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
        fetchStats(); // Update stats
      }
    } catch (error) {
      console.error('Error deleting model:', error);
      toast({
        title: 'خطأ',
        description: 'فشل حذف النموذج',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = async (model) => {
    const newPrompt = prompt('أدخل الوصف الجديد:', model.prompt);
    if (newPrompt && newPrompt !== model.prompt) {
      try {
        const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
        const response = await fetch(`${BACKEND_URL}/api/model/${model.task_id}?prompt=${encodeURIComponent(newPrompt)}`, {
          method: 'PUT',
        });
        
        if (response.ok) {
          setModels(models.map(m => 
            m.task_id === model.task_id ? { ...m, prompt: newPrompt } : m
          ));
          toast({
            title: 'تم التحديث',
            description: 'تم تحديث الوصف بنجاح',
          });
        }
      } catch (error) {
        console.error('Error updating model:', error);
        toast({
          title: 'خطأ',
          description: 'فشل تحديث الوصف',
          variant: 'destructive',
        });
      }
    }
  };

  // Filter models based on search and status
  const filteredModels = models.filter(model => {
    const matchesSearch = !searchQuery || 
      model.prompt?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || 
      model.status === statusFilter || 
      (statusFilter === 'success' && model.status === 'completed');
    
    return matchesSearch && matchesStatus;
  });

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
        {/* Header with title and stats */}
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">
            سجل النماذج
          </h1>
          <p className="text-gray-400 text-lg">
            جميع النماذج ثلاثية الأبعاد التي قمت بإنشائها
          </p>
        </div>

        {/* Statistics cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 border border-green-500/20 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <TrendingUp className="w-5 h-5 text-green-400" />
                <span className="text-2xl font-bold text-green-400">{stats.total}</span>
              </div>
              <p className="text-sm text-gray-400">إجمالي النماذج</p>
            </div>
            
            <div className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border border-blue-500/20 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <CheckCircle className="w-5 h-5 text-blue-400" />
                <span className="text-2xl font-bold text-blue-400">{stats.completed}</span>
              </div>
              <p className="text-sm text-gray-400">مكتمل</p>
            </div>
            
            <div className="bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border border-yellow-500/20 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <Clock className="w-5 h-5 text-yellow-400" />
                <span className="text-2xl font-bold text-yellow-400">{stats.processing}</span>
              </div>
              <p className="text-sm text-gray-400">قيد المعالجة</p>
            </div>
            
            <div className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border border-purple-500/20 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <TrendingUp className="w-5 h-5 text-purple-400" />
                <span className="text-2xl font-bold text-purple-400">{stats.recent_week}</span>
              </div>
              <p className="text-sm text-gray-400">هذا الأسبوع</p>
            </div>
          </div>
        )}

        {/* Search and filter */}
        <SearchAndFilter
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
        />

        {/* Models grid */}
        {filteredModels.length === 0 ? (
          <div className="text-center py-16">
            <Inbox className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-xl text-gray-400 mb-2">
              {models.length === 0 ? 'لا توجد نماذج بعد' : 'لا توجد نتائج'}
            </p>
            <p className="text-gray-500">
              {models.length === 0 ? 'ابدأ بإنشاء نموذجك الأول!' : 'جرب تغيير معايير البحث'}
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 text-sm text-gray-400">
              عرض {filteredModels.length} من {models.length} نموذج
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredModels.map((model) => (
                <ModelCard
                  key={model.task_id}
                  model={model}
                  onDelete={handleDelete}
                  onView={setSelectedModel}
                  onEdit={handleEdit}
                />
              ))}
            </div>
          </>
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

export default HistoryPage;
