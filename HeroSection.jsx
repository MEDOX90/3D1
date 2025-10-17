import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Upload, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import ModelViewer from './ModelViewer';

const HeroSection = () => {
  const [mode, setMode] = useState('general');
  const [inputType, setInputType] = useState('text');
  const [textPrompt, setTextPrompt] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [version, setVersion] = useState('v2.0');
  const [resolution, setResolution] = useState('1536P');
  const [texture, setTexture] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generatedModel, setGeneratedModel] = useState(null);
  const { toast } = useToast();

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (inputType === 'text' && !textPrompt.trim()) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال وصف للنموذج',
        variant: 'destructive'
      });
      return;
    }

    if (inputType === 'image' && !selectedImage) {
      toast({
        title: 'خطأ',
        description: 'يرجى اختيار صورة',
        variant: 'destructive'
      });
      return;
    }

    setGenerating(true);
    
    try {
      const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
      let response;

      if (inputType === 'text') {
        // Text to 3D
        response = await fetch(`${BACKEND_URL}/api/generate/text`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            prompt: textPrompt,
            model_version: version,
            texture: texture,
            mode: mode
          })
        });
      } else {
        // Image to 3D
        const formData = new FormData();
        const blob = await fetch(selectedImage).then(r => r.blob());
        formData.append('file', blob, 'image.png');
        formData.append('model_version', version);
        formData.append('texture', texture);
        formData.append('mode', mode);

        response = await fetch(`${BACKEND_URL}/api/generate/image`, {
          method: 'POST',
          body: formData
        });
      }

      if (!response.ok) {
        throw new Error('فشل في إنشاء النموذج');
      }

      const data = await response.json();
      const taskId = data.task_id;

      // Poll for task status
      const pollInterval = setInterval(async () => {
        try {
          const statusResponse = await fetch(`${BACKEND_URL}/api/task/${taskId}`);
          if (statusResponse.ok) {
            const statusData = await statusResponse.json();
            
            if (statusData.status === 'completed' || statusData.status === 'success') {
              clearInterval(pollInterval);
              setGeneratedModel(statusData.model_url);
              setGenerating(false);
              toast({
                title: 'تم بنجاح!',
                description: 'تم إنشاء النموذج ثلاثي الأبعاد بنجاح'
              });
            } else if (statusData.status === 'failed') {
              clearInterval(pollInterval);
              setGenerating(false);
              toast({
                title: 'خطأ',
                description: 'فشل في إنشاء النموذج',
                variant: 'destructive'
              });
            }
          }
        } catch (error) {
          console.error('Error polling status:', error);
        }
      }, 3000);

      // Timeout after 5 minutes
      setTimeout(() => {
        clearInterval(pollInterval);
        if (generating) {
          setGenerating(false);
          toast({
            title: 'انتهت المهلة',
            description: 'استغرق التوليد وقتاً طويلاً',
            variant: 'destructive'
          });
        }
      }, 300000);

    } catch (error) {
      console.error('Generation error:', error);
      setGenerating(false);
      toast({
        title: 'خطأ',
        description: error.message || 'حدث خطأ أثناء التوليد',
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      {/* Hero Title */}
      <div className="text-center mb-12">
        <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-green-400 to-green-600 bg-clip-text text-transparent">
          Hitem3D - مولد نماذج ثلاثية الأبعاد
        </h1>
        <p className="text-xl text-gray-400 max-w-3xl mx-auto">
          استمتع بنمذجة ثلاثية الأبعاد من الجيل التالي حيث تجتمع كفاءة Ultra3D مع دقة Sparc3D، مما يوفر سرعة وسلاسة غير مسبوقة.
        </p>
      </div>

      {/* Main Generation Interface */}
      <div className="max-w-5xl mx-auto">
        <Tabs value={mode} onValueChange={setMode} className="mb-8">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 bg-gray-900">
            <TabsTrigger value="general">عام</TabsTrigger>
            <TabsTrigger value="portrait">بورتريه</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="bg-gray-900/50 backdrop-blur-sm rounded-2xl p-8 border border-gray-800">
          <Tabs value={inputType} onValueChange={setInputType}>
            <TabsList className="bg-gray-800 mb-8">
              <TabsTrigger value="text">نص إلى 3D</TabsTrigger>
              <TabsTrigger value="image">صورة إلى 3D</TabsTrigger>
            </TabsList>

            <TabsContent value="text" className="space-y-6">
              <div>
                <Label className="text-lg mb-3 block">وصف النموذج</Label>
                <Textarea
                  placeholder="صف النموذج الذي تريد إنشاءه... (مثال: سيارة رياضية حمراء)"
                  className="min-h-32 bg-gray-800 border-gray-700 text-right resize-none"
                  value={textPrompt}
                  onChange={(e) => setTextPrompt(e.target.value)}
                />
              </div>
            </TabsContent>

            <TabsContent value="image" className="space-y-6">
              <div className="border-2 border-dashed border-gray-700 rounded-xl p-12 text-center hover:border-green-500 transition-colors cursor-pointer">
                {selectedImage ? (
                  <div className="relative">
                    <img src={selectedImage} alt="Preview" className="max-h-64 mx-auto rounded-lg" />
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => setSelectedImage(null)}
                    >
                      حذف الصورة
                    </Button>
                  </div>
                ) : (
                  <label className="cursor-pointer block">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                    <ImageIcon className="w-16 h-16 mx-auto mb-4 text-gray-500" />
                    <p className="text-xl mb-2">انقر لتحميل الصورة</p>
                    <p className="text-sm text-gray-500">الصيغ المدعومة: JPG/JPEG/PNG/Webp</p>
                    <p className="text-sm text-gray-500">الحد الأقصى للحجم: 20MB</p>
                  </label>
                )}
              </div>
            </TabsContent>
          </Tabs>

          {/* Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div>
              <Label className="mb-2 block">الإصدار</Label>
              <Select value={version} onValueChange={setVersion}>
                <SelectTrigger className="bg-gray-800 border-gray-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="v1.5">v1.5</SelectItem>
                  <SelectItem value="v2.0">v2.0</SelectItem>
                  <SelectItem value="v2.5">v2.5</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-2 block">الدقة</Label>
              <Select value={resolution} onValueChange={setResolution}>
                <SelectTrigger className="bg-gray-800 border-gray-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1024P">1024P</SelectItem>
                  <SelectItem value="1536P">1536P³</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-3">
              <Switch
                checked={texture}
                onCheckedChange={setTexture}
                id="texture"
              />
              <Label htmlFor="texture" className="cursor-pointer">النسيج</Label>
            </div>
          </div>

          {/* Generate Button */}
          <div className="mt-8 text-center">
            <Button
              onClick={handleGenerate}
              disabled={generating}
              className="bg-green-500 hover:bg-green-600 text-white px-12 py-6 text-lg rounded-full transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generating ? (
                <>
                  <Loader2 className="w-5 h-5 ml-2 animate-spin" />
                  جاري الإنشاء...
                </>
              ) : (
                'جرب مجانا'
              )}
            </Button>
          </div>
        </div>

        {/* Model Viewer */}
        {generatedModel && (
          <div className="mt-12">
            <h3 className="text-2xl font-bold mb-6 text-center">النموذج المُنشأ</h3>
            <ModelViewer modelUrl={generatedModel} />
          </div>
        )}
      </div>
    </div>
  );
};

export default HeroSection;
