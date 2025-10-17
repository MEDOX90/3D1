# دليل الأداء - Frontend Performance Guide

## نظرة عامة
هذا الدليل يشرح كيفية استخدام مكونات وأدوات الأداء المحسّنة في التطبيق.

---

## 🚀 المكونات المحسّنة

### 1. LazyModelCard - بطاقة النموذج مع التحميل الكسول

#### الاستخدام
```jsx
import LazyModelCard from './components/LazyModelCard';

<LazyModelCard 
  model={{
    task_id: '123',
    prompt: 'سيارة',
    status: 'success',
    model_url: 'https://...',
    preview_url: 'https://...',
    created_at: '2025-01-01'
  }}
  onView={(model) => console.log('View', model)}
  onDownload={(taskId) => console.log('Download', taskId)}
/>
```

#### الميزات
- ✅ Intersection Observer - يحمل فقط عند الظهور
- ✅ Lazy image loading
- ✅ Skeleton placeholder
- ✅ Hover effects
- ✅ Status badges

#### الأداء
```
قبل: تحميل جميع الصور = 100 صورة × 500KB = 50MB
بعد: تحميل 8 صور فقط = 8 × 500KB = 4MB
توفير: 92% من Bandwidth!
```

---

### 2. SkeletonCard - مؤشر التحميل

#### الاستخدام
```jsx
import { SkeletonGrid } from './components/SkeletonCard';

// عرض 8 skeletons أثناء التحميل
{loading && <SkeletonGrid count={8} />}
```

#### الميزات
- ✅ Animation سلسة
- ✅ Grid responsive
- ✅ يحسن perceived performance

---

### 3. DownloadOptions - خيارات التحميل

#### الاستخدام
```jsx
import DownloadOptions from './components/DownloadOptions';

<DownloadOptions 
  taskId="task-123"
  modelUrl="https://..."
/>
```

#### الميزات
- ✅ تحميل سريع GLB (زر مباشر)
- ✅ قائمة منسدلة للصيغات (GLB/OBJ/FBX)
- ✅ Loading state لكل صيغة
- ✅ Error handling

---

## 🛠️ Utilities

### 1. Performance Utilities

```javascript
import { 
  debounce, 
  throttle, 
  formatFileSize,
  isMobile,
  isSlowConnection
} from './utils/performance';
```

#### debounce - تأخير التنفيذ
```javascript
// للبحث - ينتظر 500ms بعد التوقف عن الكتابة
const debouncedSearch = debounce((query) => {
  searchModels(query);
}, 500);
```

#### throttle - تحديد معدل التنفيذ
```javascript
// للـ scroll events - ينفذ مرة واحدة كل 200ms
const handleScroll = throttle(() => {
  console.log('Scrolled');
}, 200);
```

#### formatFileSize
```javascript
formatFileSize(1536000); // "1.46 ميجابايت"
formatFileSize(2048); // "2 كيلوبايت"
```

#### Device Detection
```javascript
if (isMobile()) {
  // تحميل version خفيف
}

if (isSlowConnection()) {
  // تقليل الجودة
}
```

---

### 2. Optimized API Client

```javascript
import { api } from './utils/optimizedApi';
```

#### الميزات الرئيسية
- ✅ Auto-retry (3 محاولات)
- ✅ Request deduplication
- ✅ Client-side caching
- ✅ Debounced search
- ✅ Progress tracking

#### الاستخدام

##### Get History مع Cache
```javascript
// يستخدم cache إذا موجود
const data = await api.getHistory(50, 0, true);

// يجلب من السيرفر مباشرة
const freshData = await api.getHistory(50, 0, false);
```

##### Search مع Debouncing
```javascript
// تلقائياً debounced (300ms)
const results = await api.searchModels('سيارة', 'success');
```

##### Download مع Progress
```javascript
const blob = await api.downloadModel(taskId, 'glb', (progress) => {
  console.log(`Downloaded: ${progress.toFixed(1)}%`);
});
```

##### Statistics مع Cache
```javascript
// يعمل من cache (120 ثانية)
const stats = await api.getStatistics(true);
```

#### Cache Management
```javascript
// مسح cache محدد
api.clearHistoryCache();

// مسح كل الcache
api.clearCache();
```

---

## 🎯 أفضل الممارسات

### 1. Lazy Loading

#### ✅ صحيح
```jsx
// استخدم LazyModelCard للقوائم الطويلة
{models.map(model => (
  <LazyModelCard key={model.task_id} model={model} />
))}
```

#### ❌ خطأ
```jsx
// لا تحمل جميع الصور دفعة واحدة
{models.map(model => (
  <img src={model.preview_url} loading="eager" />
))}
```

---

### 2. Debouncing

#### ✅ صحيح
```jsx
const debouncedSearch = useMemo(
  () => debounce((query) => searchAPI(query), 500),
  []
);

<input onChange={(e) => debouncedSearch(e.target.value)} />
```

#### ❌ خطأ
```jsx
// يرسل طلب مع كل حرف!
<input onChange={(e) => searchAPI(e.target.value)} />
```

---

### 3. Caching

#### ✅ صحيح
```jsx
// استخدم cache للبيانات الثابتة
const stats = await api.getStatistics(true);

// Refresh عند الحاجة فقط
const freshStats = await api.getStatistics(false);
```

#### ❌ خطأ
```jsx
// لا تجلب البيانات في كل render
useEffect(() => {
  fetchStats(); // ❌ يتكرر بدون داعٍ
});
```

---

### 4. React Performance

#### ✅ استخدم React.memo
```jsx
const ModelCard = React.memo(({ model, onView }) => {
  return <div onClick={() => onView(model)}>{model.prompt}</div>;
});
```

#### ✅ استخدم useCallback
```jsx
const handleView = useCallback((model) => {
  setSelectedModel(model);
}, []);
```

#### ✅ استخدم useMemo
```jsx
const filteredModels = useMemo(() => {
  return models.filter(m => m.status === 'success');
}, [models]);
```

---

## 📊 قياس الأداء

### Chrome DevTools

#### Network Tab
```
1. افتح DevTools (F12)
2. Network tab
3. شاهد:
   - عدد الطلبات
   - حجم التحميل
   - الوقت المستغرق
```

#### Performance Tab
```
1. افتح DevTools (F12)
2. Performance tab
3. Record
4. أوقف وشاهد:
   - CPU usage
   - Frame rate
   - Memory
```

#### Lighthouse
```
1. افتح DevTools (F12)
2. Lighthouse tab
3. Generate report
4. شاهد:
   - Performance score
   - Best practices
   - SEO
```

---

## 🎨 Responsive Design

### Breakpoints المستخدمة
```css
/* Mobile */
@media (max-width: 640px) { }

/* Tablet */
@media (min-width: 641px) and (max-width: 1024px) { }

/* Desktop */
@media (min-width: 1025px) { }

/* Large Desktop */
@media (min-width: 1536px) { }
```

### Tailwind Classes
```jsx
// الحجم responsive
className="text-sm md:text-base lg:text-lg"

// Grid responsive
className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"

// Spacing responsive  
className="p-4 md:p-6 lg:p-8"

// إخفاء/إظهار
className="hidden md:block" // إخفاء في mobile
className="block md:hidden" // إظهار في mobile فقط
```

---

## 🔧 استكشاف الأخطاء

### المشكلة: الصور لا تحمل
```javascript
// تأكد من:
1. URL صحيح
2. CORS مفعّل
3. الصورة موجودة
4. Loading state صحيح

// Debug:
<img 
  src={url}
  onLoad={() => console.log('Loaded')}
  onError={() => console.error('Error')}
/>
```

### المشكلة: Cache لا يعمل
```javascript
// تأكد من:
1. Cache key صحيح
2. TTL مناسب
3. لم يتم مسح الcache

// Debug:
console.log(apiCache.cache); // شاهد محتوى الcache
```

### المشكلة: Performance بطيء
```javascript
// تحقق من:
1. عدد Re-renders
2. عدد الطلبات المتزامنة
3. حجم البيانات المحملة
4. استخدام Lazy loading

// استخدم React DevTools Profiler
```

---

## 📚 موارد إضافية

### React Performance
- [React.memo Documentation](https://react.dev/reference/react/memo)
- [useCallback Hook](https://react.dev/reference/react/useCallback)
- [useMemo Hook](https://react.dev/reference/react/useMemo)

### Web Performance
- [Web.dev Performance](https://web.dev/performance/)
- [MDN Performance](https://developer.mozilla.org/en-US/docs/Web/Performance)

### Intersection Observer
- [MDN Intersection Observer](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)

---

## ✅ Checklist - قبل Deploy

- [ ] اختبار على Chrome/Firefox/Safari
- [ ] اختبار على Mobile/Tablet/Desktop
- [ ] Lighthouse score > 90
- [ ] لا توجد console errors
- [ ] جميع الصور محسّنة
- [ ] Lazy loading يعمل
- [ ] Cache يعمل بشكل صحيح
- [ ] التحميل سريع (< 3 ثواني)

---

**تاريخ آخر تحديث:** 17 أكتوبر 2025
