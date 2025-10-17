import React from 'react';

const SkeletonCard = () => {
  return (
    <div className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700 animate-pulse">
      {/* Preview Image Skeleton */}
      <div className="aspect-square bg-gradient-to-br from-gray-700 to-gray-900">
        <div className="w-full h-full skeleton"></div>
      </div>

      {/* Card Content Skeleton */}
      <div className="p-4 space-y-3">
        {/* Title */}
        <div className="h-4 bg-gray-700 rounded skeleton"></div>
        <div className="h-4 bg-gray-700 rounded w-3/4 skeleton"></div>
        
        {/* Footer */}
        <div className="flex justify-between items-center pt-2">
          <div className="h-3 bg-gray-700 rounded w-20 skeleton"></div>
          <div className="h-3 bg-gray-700 rounded w-16 skeleton"></div>
        </div>
      </div>
    </div>
  );
};

const SkeletonGrid = ({ count = 8 }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
};

export { SkeletonCard, SkeletonGrid };
export default SkeletonCard;
