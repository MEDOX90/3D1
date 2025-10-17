import React from 'react';
import { Search, Filter, X } from 'lucide-react';
import { Button } from './ui/button';

const SearchAndFilter = ({ searchQuery, onSearchChange, statusFilter, onStatusChange }) => {
  const statusOptions = [
    { value: 'all', label: 'الكل', color: 'text-gray-400' },
    { value: 'success', label: 'مكتمل', color: 'text-green-400' },
    { value: 'processing', label: 'جاري التوليد', color: 'text-blue-400' },
    { value: 'failed', label: 'فشل', color: 'text-red-400' },
  ];

  return (
    <div className="mb-8 space-y-4">
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="ابحث في النماذج..."
          className="w-full bg-gray-900/50 border border-gray-800 rounded-xl py-3 pr-12 pl-4 text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition-colors"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Filter buttons */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-gray-400">
          <Filter className="w-4 h-4" />
          <span className="text-sm font-medium">تصفية:</span>
        </div>
        {statusOptions.map((option) => (
          <Button
            key={option.value}
            onClick={() => onStatusChange(option.value)}
            variant="outline"
            size="sm"
            className={`border-gray-800 transition-all ${
              statusFilter === option.value
                ? 'bg-green-500/20 border-green-500 text-green-400'
                : 'bg-gray-900/50 text-gray-400 hover:bg-gray-800 hover:text-white'
            }`}
          >
            {option.label}
          </Button>
        ))}
      </div>

      {/* Active filters display */}
      {(searchQuery || statusFilter !== 'all') && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-400">الفلاتر النشطة:</span>
          <div className="flex gap-2 flex-wrap">
            {searchQuery && (
              <span className="inline-flex items-center gap-1 bg-green-500/20 text-green-400 px-3 py-1 rounded-full border border-green-500/30">
                بحث: "{searchQuery}"
                <button onClick={() => onSearchChange('')} className="hover:text-green-300">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {statusFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 bg-blue-500/20 text-blue-400 px-3 py-1 rounded-full border border-blue-500/30">
                حالة: {statusOptions.find(opt => opt.value === statusFilter)?.label}
                <button onClick={() => onStatusChange('all')} className="hover:text-blue-300">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchAndFilter;
