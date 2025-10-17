import { useEffect, useState, useRef } from 'react';

/**
 * Hook for lazy loading with Intersection Observer
 * @param {Object} options - Intersection Observer options
 * @returns {Array} [ref, isVisible]
 */
export const useIntersectionObserver = (options = {}) => {
  const [isVisible, setIsVisible] = useState(false);
  const elementRef = useRef(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(element);
        }
      },
      {
        rootMargin: options.rootMargin || '50px',
        threshold: options.threshold || 0.01,
        ...options
      }
    );

    observer.observe(element);

    return () => {
      if (element) {
        observer.unobserve(element);
      }
    };
  }, [options.rootMargin, options.threshold]);

  return [elementRef, isVisible];
};

export default useIntersectionObserver;
