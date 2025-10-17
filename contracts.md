# Hitem3D - عقود API وخطة التكامل

## 1. عقود API

### 1.1 توليد نموذج من نص (Text to 3D)
**Endpoint:** `POST /api/generate/text`

**Request:**
```json
{
  "prompt": "سيارة رياضية حمراء",
  "model_version": "v2.0",
  "texture": true,
  "mode": "general"
}
```

**Response:**
```json
{
  "task_id": "task_123abc",
  "status": "processing",
  "message": "جاري إنشاء النموذج..."
}
```

### 1.2 توليد نموذج من صورة (Image to 3D)
**Endpoint:** `POST /api/generate/image`

**Request:** `multipart/form-data`
- file: image file
- model_version: string
- texture: boolean
- mode: string

**Response:**
```json
{
  "task_id": "task_456def",
  "status": "processing",
  "message": "جاري إنشاء النموذج..."
}
```

### 1.3 التحقق من حالة المهمة
**Endpoint:** `GET /api/task/{task_id}`

**Response:**
```json
{
  "task_id": "task_123abc",
  "status": "completed",
  "progress": 100,
  "model_url": "https://...",
  "preview_url": "https://...",
  "created_at": "2025-01-17T12:00:00Z"
}
```

### 1.4 الحصول على السجل
**Endpoint:** `GET /api/history`

**Response:**
```json
{
  "models": [
    {
      "id": "model_123",
      "prompt": "سيارة رياضية حمراء",
      "model_url": "https://...",
      "preview_url": "https://...",
      "status": "completed",
      "created_at": "2025-01-17T12:00:00Z"
    }
  ]
}
```

### 1.5 تحميل النموذج
**Endpoint:** `GET /api/download/{task_id}`

**Response:** File download

## 2. البيانات المموهة في mock.js

الملفات التي سيتم استبدالها:
- `mockModels`: سيتم استبدالها ببيانات من MongoDB
- `mockGenerationResponse`: سيتم استبدالها باستجابة Tripo3D API الفعلية
- `mockTaskStatus`: سيتم استبدالها بحالة المهمة الفعلية من Tripo3D

## 3. خطة تطوير الباك إند

### 3.1 التكاملات المطلوبة
1. **Tripo3D API**: للتوليد الفعلي للنماذج
   - Text-to-3D
   - Image-to-3D
   - Task status checking

2. **Emergent LLM (OpenAI)**: لتحسين النصوص العربية
   - تحسين الأوصاف العربية
   - ترجمة للإنجليزية إذا لزم الأمر

3. **MongoDB**: لتخزين:
   - سجل النماذج المولدة
   - معلومات المهام
   - معلومات المستخدمين (للمستقبل)

### 3.2 نماذج البيانات (MongoDB Models)

**Model Schema:**
```python
{
  "_id": ObjectId,
  "task_id": str,
  "prompt": str,
  "model_version": str,
  "texture": bool,
  "mode": str,
  "status": str,  # pending, processing, completed, failed
  "progress": int,
  "model_url": str,
  "preview_url": str,
  "created_at": datetime,
  "updated_at": datetime,
  "tripo_task_id": str
}
```

### 3.3 معالجة النصوص العربية
- استقبال النص العربي من المستخدم
- استخدام Emergent LLM لتحسين الوصف إذا كان قصيراً
- ترجمة النص للإنجليزية إذا لزم الأمر لـ Tripo3D
- تخزين النص الأصلي بالعربية

## 4. تكامل Frontend و Backend

### 4.1 التغييرات المطلوبة في Frontend

**HeroSection.jsx:**
- استبدال `setTimeout` في `handleGenerate` باستدعاء API حقيقي
- إضافة polling لحالة المهمة
- عرض التقدم الفعلي

**HistoryPage.jsx:**
- استدعاء `/api/history` لجلب البيانات الفعلية
- عرض النماذج المخزنة في قاعدة البيانات

**ModelViewer.jsx:**
- استخدام روابط النماذج الفعلية من Tripo3D

### 4.2 معالجة الأخطاء
- عرض رسائل خطأ واضحة بالعربية
- معالجة حالات الفشل في التوليد
- معالجة انتهاء مهلة API

### 4.3 إدارة الحالة
- تخزين task_id في localStorage
- متابعة حالة التوليد
- تحديث UI تلقائياً عند اكتمال التوليد

## 5. اعتبارات الأداء والأمان

### 5.1 الأداء
- استخدام polling ذكي (زيادة الفترة الزمنية تدريجياً)
- تخزين مؤقت للنماذج المكتملة
- ضغط الصور المعاينة

### 5.2 الأمان
- التحقق من صحة المدخلات
- حد أقصى لحجم الملفات (20MB)
- التحقق من نوع الملفات المرفوعة
- حماية API keys في متغيرات البيئة

## 6. الخطوات التالية للتنفيذ

1. ✅ إنشاء ملف contracts.md
2. ⏳ إعداد Tripo3D API في الباك إند
3. ⏳ إعداد Emergent LLM integration
4. ⏳ إنشاء نماذج MongoDB
5. ⏳ تطوير endpoints الباك إند
6. ⏳ تكامل الفرونت إند مع الباك إند
7. ⏳ الاختبار الشامل
