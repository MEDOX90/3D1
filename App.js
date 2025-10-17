import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from './components/ui/toaster';
import './App.css';

// Lazy load pages for better performance
const HomePage = lazy(() => import('./pages/OptimizedHistoryPage'));
const HistoryPage = lazy(() => import('./pages/OptimizedHistoryPage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));

// Loading component
const LoadingFallback = () => (
  <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple-500 mx-auto"></div>
      <p className="mt-4 text-white text-lg">جاري التحميل...</p>
    </div>
  </div>
);

function App() {
  return (
    <div className="App" dir="rtl">
      <BrowserRouter>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;
