import type { Href } from 'expo-router';

export type Task = {
  id: string;
  title: string;
  keywords: string;
  href?: Href;
};

export type TaskSection = {
  title: string;
  keywords: string;
  data: Task[];
};

/** Available demos link to their routes; remaining tasks stay as catalogue placeholders. */
export const TASK_SECTIONS: TaskSection[] = [
  {
    title: 'Generative AI',
    keywords: 'generation language',
    data: [
      {
        id: 'llm-chat',
        href: '/llm-chat',
        title: 'Local chat',
        keywords: 'LLM conversation assistant LFM',
      },
      {
        id: 'image-description',
        href: '/image-description',
        title: 'Image descriptions',
        keywords: 'VLM vision language photo caption visual chat LFM',
      },
      {
        id: 'media-stories',
        href: '/media-stories',
        title: 'Media stories',
        keywords: 'VLM photos videos clips collection analyze caption local LFM',
      },
      {
        id: 'widget-builder',
        href: '/widget-builder',
        title: 'Tiny widget builder',
        keywords:
          'chat LLM constrained decoding generation JSON grammar UI interface interactive forms',
      },
      {
        id: 'text-to-image',
        href: '/text-to-image',
        title: 'Text to image',
        keywords: 'vision image generation pictures SDXS DreamShaper',
      },
    ],
  },
  {
    title: 'Computer vision',
    keywords: 'vision photo image',
    data: [
      {
        id: 'depth-estimation',
        href: '/depth-estimation',
        title: 'Depth estimation',
        keywords: 'focus blur bokeh portrait distance Depth Anything',
      },
      {
        id: 'inpainting',
        href: '/inpainting',
        title: 'Photo cleanup',
        keywords: 'inpainting MI-GAN migan erase remove objects retouch brush',
      },
      {
        id: 'style-transfer',
        href: '/style-transfer',
        title: 'Style transfer',
        keywords: 'art painting mosaic',
      },
      {
        id: 'instance-segmentation',
        href: '/instance-segmentation',
        title: 'Instance segmentation',
        keywords: 'detect mask instances YOLO',
      },
      {
        id: 'keypoint-detection',
        href: '/keypoint-detection',
        title: 'Pose estimation',
        keywords: 'keypoints body skeleton YOLO',
      },
      {
        id: 'ocr',
        href: '/ocr',
        title: 'Text recognition',
        keywords: 'OCR read text PaddleOCR',
      },
      {
        id: 'semantic-segmentation',
        href: '/semantic-segmentation',
        title: 'Semantic segmentation',
        keywords: 'pixel masks DeepLab',
      },
      {
        id: 'object-detection',
        href: '/object-detection',
        title: 'Object detection',
        keywords: 'locate classify objects SSDlite MobileNet YOLO',
      },
      {
        id: 'image-classification',
        href: '/image-classification',
        title: 'Image classification',
        keywords: 'identify categories EfficientNet',
      },
    ],
  },
  {
    title: 'Real time',
    keywords: 'vision video camera',
    data: [
      {
        id: 'silhouette-rain',
        href: '/silhouette-rain',
        title: 'Matrix code rain',
        keywords: 'silhouette particles physics camera selfie segmentation mask ExecuTorch',
      },
      {
        id: 'realtime-object-detection',
        href: '/realtime-object-detection',
        title: 'Live object detection',
        keywords: 'continuous streaming YOLO',
      },
    ],
  },
  {
    title: 'Audio & speech',
    keywords: 'speech audio voice sound',
    data: [
      {
        id: 'voice-conversation',
        href: '/voice-conversation',
        title: 'Voice conversation',
        keywords: 'Reverb voice cloning chat assistant Whisper LFM2.5 VL 450M microphone VAD',
      },
      {
        id: 'text-to-speech',
        href: '/text-to-speech',
        title: 'Text to speech',
        keywords: 'synthesis speak Kokoro',
      },
      {
        id: 'voice-cloning',
        href: '/voice-cloning',
        title: 'Voice cloning',
        keywords: 'Reverb text to speech synthesis record microphone narrator',
      },
      {
        id: 'speech-to-text',
        href: '/speech-to-text',
        title: 'Speech to text',
        keywords: 'transcription recognition Whisper',
      },
      {
        id: 'voice-activity-detection',
        href: '/voice-activity-detection',
        title: 'Voice activity detection',
        keywords: 'microphone silence FSMN VAD',
      },
    ],
  },
  {
    title: 'Embeddings & search',
    keywords: 'vision image text',
    data: [
      {
        id: 'image-embeddings',
        href: '/image-embeddings',
        title: 'Multimodal search',
        keywords: 'photo collection semantic similarity text CLIP',
      },
      {
        id: 'colbert-retrieval',
        href: '/colbert-retrieval',
        title: 'ColBERT retrieval',
        keywords: 'text document search token embeddings MaxSim LFM',
      },
    ],
  },
  {
    title: 'Natural language processing',
    keywords: 'language text',
    data: [
      {
        id: 'privacy-filter',
        href: '/privacy-filter',
        title: 'Privacy filter',
        keywords: 'chat redact personal information PII',
      },
      {
        id: 'translation',
        href: '/translation',
        title: 'Translation',
        keywords: 'language English German Opus MT',
      },
    ],
  },
];

export function filterTasks(query: string): TaskSection[] {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);

  return TASK_SECTIONS.map((section) => ({
    ...section,
    data: section.data.filter((task) => {
      const searchable = `${section.title} ${section.keywords} ${task.title} ${task.keywords}`;
      const normalized = searchable.toLocaleLowerCase();

      return terms.every((term) => normalized.includes(term));
    }),
  })).filter((section) => section.data.length > 0);
}
