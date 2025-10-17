// Mock data for Hitem3D clone

export const mockModels = [
  {
    id: '1',
    prompt: 'سيارة رياضية حمراء',
    imageUrl: 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=400',
    modelUrl: 'https://cdn.glitch.me/36cb8393-65c6-408d-a538-055ada20431b/Avocado.glb',
    status: 'completed',
    createdAt: '2025-01-15T10:30:00Z'
  },
  {
    id: '2',
    prompt: 'كرسي خشبي عتيق',
    imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400',
    modelUrl: 'https://cdn.glitch.me/36cb8393-65c6-408d-a538-055ada20431b/Avocado.glb',
    status: 'completed',
    createdAt: '2025-01-14T15:20:00Z'
  },
  {
    id: '3',
    prompt: 'شجرة نخيل استوائية',
    imageUrl: 'https://images.unsplash.com/photo-1519124028944-ee7e9490f4ca?w=400',
    modelUrl: 'https://cdn.glitch.me/36cb8393-65c6-408d-a538-055ada20431b/Avocado.glb',
    status: 'completed',
    createdAt: '2025-01-13T09:15:00Z'
  }
];

export const mockGenerationResponse = {
  taskId: 'mock-task-123',
  status: 'processing',
  progress: 0
};

export const mockTaskStatus = {
  taskId: 'mock-task-123',
  status: 'completed',
  progress: 100,
  modelUrl: 'https://cdn.glitch.me/36cb8393-65c6-408d-a538-055ada20431b/Avocado.glb',
  previewUrl: 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=400'
};
