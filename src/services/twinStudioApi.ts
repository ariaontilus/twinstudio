import {
  Model,
  ModelFilters,
  VideoGenerationRequest,
  GeneratedVideoResult,
  TwinDraft,
  UserSession,
  ContactInquiry,
} from '../types';
import { INITIAL_MODELS } from '../data/mockModels';
import { cmsStore, CmsModel } from '../lib/cmsStore';

const STORAGE_KEY_MODELS = 'twinstudio_models_v2';
const STORAGE_KEY_USER = 'twinstudio_user_v2';

export const DEFAULT_USER: UserSession = {
  id: 'usr_marketer_01',
  name: 'Alex Rivera',
  email: 'alex@brandgrowth.co',
  role: 'Growth Marketing Lead',
  company: 'Loom & Tide Labs',
};

function cmsModelToFrontendModel(m: CmsModel): Model {
  return {
    id: m.id,
    name: m.name,
    role: m.role || m.discipline,
    age: 26,
    gender: m.gender,
    ethnicity: 'Malaysian',
    niche: (m.niche || 'Beauty & Skincare') as any,
    bio: m.bio,
    personalityTraits: (m.traits || ['Relatable', 'Articulate', 'Warm']) as any,
    languages: (m.languages || ['English']) as any,
    tags: [m.discipline, m.niche].filter(Boolean),
    bestFor: 'TikTok Ads, Reels & UGC',
    voiceLabel: 'Natural Studio Voice',
    voiceAccent: 'Neutral English / Bilingual',
    avatarBgGradient: 'linear-gradient(135deg, #f5f3ef, #e2dfd9)',
    avatarAccent: '#8C6D4F',
    anglePhotos: {
      front: m.photoUrl || m.angles?.front || m.angles?.left || m.angles?.right || '/hero-bust.webp',
      side: m.angles?.left || m.photoUrl || m.angles?.front || '/hero-bust.webp',
      up: m.angles?.front || m.photoUrl || '/hero-bust.webp',
      down: m.angles?.right || m.photoUrl || '/hero-bust.webp',
    },
    sampleClips: [
      {
        id: 'clip-1',
        style: 'Talking head',
        title: 'Product Review Hook',
        duration: '0:15',
        description: m.bio,
        slug: 'hook',
      },
    ],
    characterKit: {
      promptBlock: m.characterPrompt || m.bio,
      voiceSampleUrl: m.voiceSamples?.en || '',
      voiceDuration: '0:10',
      palette: ['#151514', '#ebe9e5', '#8C6D4F'],
      fileAssets: {
        front: m.photoUrl || m.angles?.front || '/hero-bust.webp',
        side: m.angles?.left || m.photoUrl || '/hero-bust.webp',
        up: m.photoUrl || m.angles?.front || '/hero-bust.webp',
        down: m.angles?.right || m.photoUrl || '/hero-bust.webp',
        clipSelfie: m.sampleVideoUrl || '#sample',
        clipTalkingHead: m.sampleVideoUrl || '#sample',
        clipDemo: m.sampleVideoUrl || '#sample',
      },
    },
  } as any;
}

class TwinStudioApiService {
  private getStoredModels(): Model[] {
    try {
      const cmsModels = cmsStore.getModels();
      if (cmsModels && cmsModels.length > 0) {
        return cmsModels.map(cmsModelToFrontendModel);
      }
      const data = sessionStorage.getItem(STORAGE_KEY_MODELS);
      if (data) {
        return JSON.parse(data);
      }
    } catch {
      // Fallback
    }
    return [...INITIAL_MODELS];
  }

  private saveStoredModels(models: Model[]): void {
    try {
      sessionStorage.setItem(STORAGE_KEY_MODELS, JSON.stringify(models));
    } catch {
      // Ignore quota
    }
  }

  public getUserSession(): UserSession | null {
    try {
      const data = sessionStorage.getItem(STORAGE_KEY_USER);
      if (data) {
        return JSON.parse(data);
      }
    } catch {
      // Fallback
    }
    return null;
  }

  public signIn(user: UserSession = DEFAULT_USER): UserSession {
    sessionStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    return user;
  }

  public signOut(): void {
    sessionStorage.removeItem(STORAGE_KEY_USER);
  }

  public async getModels(filters?: ModelFilters): Promise<Model[]> {
    await new Promise((res) => setTimeout(res, 140));

    let models = this.getStoredModels();

    if (filters) {
      if (filters.search.trim()) {
        const query = filters.search.toLowerCase().trim();
        models = models.filter(
          (m) =>
            m.name.toLowerCase().includes(query) ||
            m.role.toLowerCase().includes(query) ||
            m.bio.toLowerCase().includes(query) ||
            m.niche.toLowerCase().includes(query) ||
            m.tags.some((t) => t.toLowerCase().includes(query)) ||
            m.personalityTraits.some((trait) => trait.toLowerCase().includes(query))
        );
      }

      if (filters.gender !== 'All') {
        models = models.filter((m) => m.gender === filters.gender);
      }

      if (filters.niche !== 'All') {
        models = models.filter((m) => m.niche === filters.niche);
      }

      if (filters.language !== 'All') {
        models = models.filter((m) => m.languages.includes(filters.language as any));
      }
    }

    return models;
  }

  public async getModelById(idOrSlug: string): Promise<Model | null> {
    const models = this.getStoredModels();
    const found = models.find((m) => m.id === idOrSlug || m.name.toLowerCase() === idOrSlug.toLowerCase());
    return found || null;
  }

  public async replaceModelMedia(modelId: string, slot: 'front' | 'side' | 'up' | 'down', dataUrl: string): Promise<Model> {
    const models = this.getStoredModels();
    const idx = models.findIndex((m) => m.id === modelId);
    if (idx === -1) throw new Error('Model not found');

    const model = models[idx];
    model.anglePhotos = { ...model.anglePhotos, [slot]: dataUrl };
    if (slot === 'front') {
      model.characterKit.fileAssets.front = dataUrl;
    }

    this.saveStoredModels(models);
    return model;
  }

  public async generateVideoAd(req: any): Promise<GeneratedVideoResult> {
    await new Promise((res) => setTimeout(res, 2200));
    const models = this.getStoredModels();
    const model = models.find((m) => m.id === req.modelId) || models[0];

    const wordCount = req.script.split(/\s+/).filter(Boolean).length;
    const durationSeconds = Math.max(8, Math.round(wordCount / 2.6));

    return {
      id: `vid_${Date.now()}`,
      modelId: model.id,
      modelName: model.name,
      script: req.script,
      caption: `${model.name} · ${req.language} · ${req.style}`,
      style: req.style,
      videoUrl: req.modelId.includes('marcus') ? '/marcus-sample.mp4' : '#sample-stream',
      durationSeconds,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      aspectRatio: req.aspectRatio || '9:16',
    };
  }

  public async createCustomTwin(draft: any): Promise<Model> {
    await new Promise((res) => setTimeout(res, 1800));

    const newModel: Model = {
      id: `twin_${Date.now()}`,
      slug: `twin_${Date.now()}`,
      name: draft.name,
      role: 'Private Creator Twin',
      age: 26,
      gender: 'Female',
      ethnicity: 'Malaysian',
      niche: 'Beauty & Skincare',
      bio: 'Verified private digital twin calibrated from user daylight headshots and voice sample.',
      personalityTraits: ['Verified', 'Private', 'Authentic'],
      languages: ['English (US)', 'English (UK)'] as any,
      tags: ['Private Twin', draft.brandChannel || 'Brand'],
      bestFor: ['Private Brand Channels'],
      voiceLabel: 'Private Creator Voice',
      voiceAccent: 'Neutral English',
      avatarBgGradient: 'linear-gradient(135deg, #f5f3ef, #e2dfd9)',
      avatarAccent: '#8C6D4F',
      anglePhotos: {
        front: draft.photos[0] || '/hero-bust.webp',
        side: draft.photos[1] || draft.photos[0] || '/hero-bust.webp',
        up: draft.photos[0] || '/hero-bust.webp',
        down: draft.photos[2] || draft.photos[0] || '/hero-bust.webp',
      },
      sampleClips: [
        {
          id: 'clip-twin',
          style: 'Talking head',
          title: 'Custom Twin Hook',
          duration: '0:15',
          description: 'Custom generated video hook',
          slug: 'hook',
        },
      ],
      characterKit: {
        promptBlock: `Private Twin: ${draft.name}`,
        voiceSampleUrl: draft.voiceSample?.dataUrl || '',
        voiceDuration: '0:10',
        palette: ['#151514', '#ebe9e5', '#8C6D4F'],
        fileAssets: {
          front: draft.photos[0] || '/hero-bust.webp',
          side: draft.photos[1] || '/hero-bust.webp',
          up: '/hero-bust.webp',
          down: '/hero-bust.webp',
          clipSelfie: '#sample',
          clipTalkingHead: '#sample',
          clipDemo: '#sample',
        },
      },
    };

    const cmsModel: CmsModel = {
      id: newModel.id,
      slug: newModel.id,
      name: newModel.name,
      creatorNumber: 'Private Twin',
      role: newModel.role,
      discipline: 'Custom Twin',
      niche: 'Private Brand Channel',
      year: '2026',
      bio: newModel.bio,
      gender: newModel.gender,
      traits: newModel.personalityTraits,
      languages: newModel.languages as any,
      tone: newModel.voiceLabel,
      status: 'published',
      photoUrl: newModel.anglePhotos.front,
      angles: {
        front: newModel.anglePhotos.front,
        left: newModel.anglePhotos.side,
        right: newModel.anglePhotos.down,
      },
      voiceSamples: { en: newModel.characterKit.voiceSampleUrl },
      voiceIds: { en: '21m00Tcm4TlvDq8ikWAM' },
      sampleVideoUrl: '#sample-stream',
      characterPrompt: newModel.characterKit.promptBlock,
      specs: {
        bestFor: 'Private Brand Channels',
        speakingStyle: 'Natural Creator Voice',
        cameraStyles: 'Selfie, Talking head',
        turnaround: '~2 minutes per clip',
      },
    };

    cmsStore.saveModel(cmsModel);
    return newModel;
  }

  public async submitContact(inquiry: ContactInquiry): Promise<boolean> {
    await new Promise((res) => setTimeout(res, 800));
    const inquiries = JSON.parse(localStorage.getItem('twinstudio_inquiries_v1') || '[]');
    inquiries.push({ ...inquiry, id: `inq_${Date.now()}`, createdAt: new Date().toISOString() });
    localStorage.setItem('twinstudio_inquiries_v1', JSON.stringify(inquiries));
    return true;
  }
}

export const api = new TwinStudioApiService();
