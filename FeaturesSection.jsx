import React from 'react';
import { Sparkles, Box, Layers } from 'lucide-react';

const FeaturesSection = () => {
  const features = [
    {
      icon: <Sparkles className="w-12 h-12 text-green-400" />,
      title: 'دقة عالية',
      description: 'كل تفصيل مهم. يضمن خط الإنتاج عالي الدقة لدينا الحفاظ على أدق القوام والحواف والانتقالات بوضوح.'
    },
    {
      icon: <Box className="w-12 h-12 text-green-400" />,
      title: 'هندسة كاملة',
      description: 'لا اختصارات. يعيد الذكاء الاصطناعي لدينا بناء الهندسة الكاملة والمناطق المخفية لنموذج 360° حقيقي.'
    },
    {
      icon: <Layers className="w-12 h-12 text-green-400" />,
      title: 'دقة السطح',
      description: 'انس النتوءات والضوضاء. نقدم أسطح ناعمة خالية من العيوب مع خطوط مادية دقيقة وتظليل محسّن جاهز للإنتاج.'
    }
  ];

  return (
    <div className="py-24 bg-gradient-to-b from-transparent to-gray-900/50">
      <div className="container mx-auto px-4">
        <h2 className="text-4xl md:text-5xl font-bold text-center mb-16 bg-gradient-to-r from-green-400 to-green-600 bg-clip-text text-transparent">
          لماذا Hitem3D
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-6xl mx-auto">
          {features.map((feature, index) => (
            <div
              key={index}
              className="text-center p-8 rounded-2xl bg-gray-900/30 border border-gray-800 hover:border-green-500/50 transition-all duration-300 hover:transform hover:scale-105"
            >
              <div className="flex justify-center mb-6">
                {feature.icon}
              </div>
              <h3 className="text-2xl font-bold mb-4 text-green-400">
                {feature.title}
              </h3>
              <p className="text-gray-400 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FeaturesSection;
