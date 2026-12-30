import { useState, useEffect } from 'react';
import { supabaseService, isSupabaseConfigured } from '../services/supabaseClient';

// =============================================================================
// TYPES & SCHEMAS
// =============================================================================

export interface ApproachStepContent {
  num: string;
  tab: string;
  title: string;
  text: string;
}

export interface StatItemContent {
  value: string;
  label: string;
}

export interface SiteContent {
  hero: {
    eyebrow: string;
    headingSans: string;
    headingItalic: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    watermark: string;
    heroAvatarImageUrl?: string;
  };
  statement: {
    eyebrow: string;
    line1: string;
    line2Prefix: string;
    line2Accent: string;
    description: string;
    ctaText: string;
  };
  selectedWork: {
    eyebrow: string;
    headingSans: string;
    headingItalic: string;
    allModelsText: string;
  };
  approach: {
    eyebrow: string;
    headingSans: string;
    headingItalic: string;
    steps: ApproachStepContent[];
  };
  stats: StatItemContent[];
  marquee: string[];
  footer: {
    headingSans: string;
    headingItalic: string;
    ctaButton: string;
    email: string;
    phone: string;
    address: string;
    copyright: string;
    credit: string;
  };
  about: {
    eyebrow: string;
    titleSans: string;
    titleItalic: string;
    description: string;
    storyTitle: string;
    storyText: string;
  };
  contact: {
    eyebrow: string;
    titleSans: string;
    titleItalic: string;
    description: string;
    email: string;
    phone: string;
    address: string;
  };
}

export interface CmsModel {
  id: string;
  slug: string;
  name: string;
  creatorNumber: string;
  role: string;
  discipline: string;
  niche: string;
  year: string;
  bio: string;
  gender: 'Female' | 'Male' | 'Non-binary';
  traits: string[];
  languages: string[];
  tone: string;
  status: 'published' | 'draft';
  photoUrl?: string;
  angles: {
    front?: string;
    left?: string;
    right?: string;
  };
  voiceSamples: {
    en?: string;
    ms?: string;
    zh?: string;
  };
  voiceIds: {
    en?: string;
    ms?: string;
    zh?: string;
  };
  sampleVideoUrl?: string;
  characterPrompt?: string;
  specs: {
    bestFor: string;
    speakingStyle: string;
    cameraStyles: string;
    turnaround: string;
  };
}

// =============================================================================
// DEFAULT FACTORY CONTENT
// =============================================================================

export const DEFAULT_SITE_CONTENT: SiteContent = {
  hero: {
    eyebrow: 'AI HUMAN STUDIO, EST. 2026',
    headingSans: 'Your AI Twin.',
    headingItalic: 'Real Content.\nLess Effort.',
    description:
      'Create lifelike AI twins for UGC, marketing and social content — in minutes. No camera, no studio, no limits.',
    primaryCta: 'Create your twin',
    secondaryCta: 'Explore models',
    watermark: 'twin',
    heroAvatarImageUrl: '/hero-bust.webp',
  },
  statement: {
    eyebrow: 'The Studio',
    line1: 'We give shape to',
    line2Prefix: 'what is still ',
    line2Accent: 'in motion.',
    description:
      'TwinStudio is an independent AI studio working across likeness, voice, motion and UGC video. We take scripts that are still loose and give them a human form that holds.',
    ctaText: 'About the studio',
  },
  selectedWork: {
    eyebrow: 'Selected creators',
    headingSans: 'Creators that ',
    headingItalic: 'hold a feed.',
    allModelsText: 'All models',
  },
  approach: {
    eyebrow: 'Approach',
    headingSans: 'From noise ',
    headingItalic: 'to form.',
    steps: [
      {
        num: '01',
        tab: 'Identity',
        title: 'Digital Likeness & Structure',
        text: 'We start from biometric ground truth. Cranium proportions, bone planes, and skin reflectance stay consistent across any virtual lighting environment.',
      },
      {
        num: '02',
        tab: 'Voice',
        title: 'Acoustic Cadence & Breath',
        text: 'Speech models capture localized accents, natural conversational pauses, and subtle breath intake so your creator speaks like a real human.',
      },
      {
        num: '03',
        tab: 'Motion',
        title: 'Dynamic Organic Movement',
        text: 'Contrapposto shoulder shifts, natural blinking patterns, and authentic head micro-gestures prevent the artificial robotic stare of legacy tools.',
      },
      {
        num: '04',
        tab: 'Delivery',
        title: 'Turnkey 4K Creator Video',
        text: 'A fully cleared digital twin. Input any direct response ad script and export ready-to-run 9:16 vertical video with lip-sync in under sixty seconds.',
      },
    ],
  },
  stats: [
    { value: '64', label: 'Projects delivered' },
    { value: '11', label: 'Languages & dialects' },
    { value: '7', label: 'Creator personas' },
    { value: '98%', label: 'Direct response lift' },
  ],
  marquee: [
    'Performance Hooks',
    'Facial Cadence',
    'Verified Twins',
    'Studio Quality',
    'High Velocity UGC',
    'Subsurface Diffusion',
  ],
  footer: {
    headingSans: 'Have a campaign still in motion? ',
    headingItalic: "Let's give it a face.",
    ctaButton: 'Start a project',
    email: 'hello@twinstudio.ai',
    phone: '+60 3 0000 0000',
    address: 'Bangsar South, 59200 Kuala Lumpur, Malaysia',
    copyright: '© 2026 TwinStudio',
    credit: 'Ontilus Technologies',
  },
  about: {
    eyebrow: 'Our Mission',
    titleSans: 'Video production without the ',
    titleItalic: 'camera.',
    description:
      'We built TwinStudio so growth marketers and DTC founders can test authentic video scripts without booking flights or waiting weeks for creator revisions.',
    storyTitle: 'Why we started TwinStudio',
    storyText:
      'Paid social marketing moves fast. An ad concept that works on Monday might stop converting by Friday. Most teams want to test twenty different hooks each week, but real video shoots take weeks and cost thousands of dollars. TwinStudio pairs pre-cleared synthetic actors with conversational speech models. Marketers write scripts in plain English and download high resolution UGC takes in minutes.',
  },
  contact: {
    eyebrow: 'Get In Touch',
    titleSans: "Let's talk about your ",
    titleItalic: 'creator pipeline.',
    description:
      'Connect with our engineering and creator team for enterprise custom twin generation, volume video rendering, or custom likeness clearance.',
    email: 'hello@twinstudio.ai',
    phone: '+60 3 0000 0000',
    address: 'Bangsar South, 59200 Kuala Lumpur, Malaysia',
  },
};

export const DEFAULT_CMS_MODELS: CmsModel[] = [
  {
    id: 'alya-creator-01',
    slug: 'alya',
    name: 'Alya',
    creatorNumber: 'Creator No. 01',
    role: 'Beauty & Lifestyle Creator',
    discipline: 'Beauty & Lifestyle',
    niche: 'Skincare, Clean Beauty & Morning Routines',
    year: '2026',
    bio: 'Paced, warm conversational delivery with natural skin texture and organic eye saccades. Trained for high-converting TikTok & Instagram UGC ads.',
    gender: 'Female',
    traits: ['Articulate', 'Warm', 'Relatable', 'Gentle'],
    languages: ['English', 'Bahasa Malaysia', 'Mandarin'],
    tone: 'Warm, relatable, authentic',
    status: 'published',
    angles: {},
    voiceSamples: {},
    voiceIds: {
      en: '21m00Tcm4TlvDq8ikWAM',
      ms: 'AZnzlk1XvdvUeBnXmlld',
      zh: 'EXAVITQu4vr4xnSDxMaL',
    },
    characterPrompt:
      'Model: Alya, 24, Malaysian Malay, warm studio key-lighting, neutral cream knit sweater, confident eye-level framing, crisp acoustic voice track.',
    specs: {
      bestFor: 'Skincare, TikTok Shop, Reels',
      speakingStyle: 'Warm, relatable, authentic',
      cameraStyles: 'Selfie, Talking head, Demo',
      turnaround: '~2 minutes per 9:16 clip',
    },
  },
  {
    id: 'marcus-creator-02',
    slug: 'marcus',
    name: 'Marcus',
    creatorNumber: 'Creator No. 02',
    role: 'Tech & Gadgets Reviewer',
    discipline: 'Tech & Gadgets',
    niche: 'Smartphones, Productivity Software & Desk Setup',
    year: '2026',
    bio: 'Articulate feature walkthroughs and direct camera gaze. Clean studio key-light with subtle natural head tilt during explanations.',
    gender: 'Male',
    traits: ['Authoritative', 'Sharp', 'Modern', 'Paced'],
    languages: ['English', 'Mandarin'],
    tone: 'Authoritative, sharp, modern',
    status: 'published',
    angles: {},
    voiceSamples: {},
    voiceIds: {
      en: 'ErXwobaYiN019PkySvjV',
      zh: 'VR6AewLTigWG4xSOukaG',
    },
    characterPrompt:
      'Model: Marcus, 28, Malaysian Chinese, crisp desk setup side-lighting, black crewneck, tech reviewer framing, punchy delivery.',
    specs: {
      bestFor: 'Productivity SaaS, Smart Devices, B2B',
      speakingStyle: 'Authoritative, sharp, modern',
      cameraStyles: 'Talking head, Product demo',
      turnaround: '~2 minutes per 9:16 clip',
    },
  },
];

// =============================================================================
// STORAGE CONSTANTS & EVENTS
// =============================================================================

const STORAGE_CONTENT_KEY = 'twinstudio_cms_content_v2';
const STORAGE_MODELS_KEY = 'twinstudio_cms_models_v1';
const CMS_UPDATE_EVENT = 'twinstudio_cms_updated';

const IDB_NAME = 'twinstudio_media_db_v1';
const IDB_STORE = 'media_blobs';

// =============================================================================
// INDEXEDDB PROMISE WRAPPER FOR MEDIA BLOBS
// =============================================================================

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putMediaBlob(key: string, blob: string | Blob | File): Promise<string> {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.put(blob, key);
    req.onsuccess = () => resolve(key);
    req.onerror = () => reject(req.error);
  });
}

export async function getMediaBlob(key: string): Promise<string | Blob | null> {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteMediaBlob(key: string): Promise<void> {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    const store = tx.objectStore(IDB_STORE);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function listMediaKeys(): Promise<string[]> {
  const db = await openMediaDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.getAllKeys();
    req.onsuccess = () => resolve((req.result as string[]) || []);
    req.onerror = () => reject(req.error);
  });
}

// =============================================================================
// PERMANENT INDEXEDDB MEDIA CACHE (NEVER EXPIRES, GIGABYTES CAPACITY)
// =============================================================================

// In-memory cache for instant zero-latency image access (key -> persistent Data URL)
export const mediaCache = new Map<string, string>();

export function getMediaUrl(keyOrUrl?: string): string | undefined {
  if (!keyOrUrl) return undefined;
  if (keyOrUrl.startsWith('data:') || keyOrUrl.startsWith('http:') || keyOrUrl.startsWith('/')) {
    return keyOrUrl;
  }
  if (keyOrUrl.startsWith('idb:')) {
    const rawKey = keyOrUrl.replace('idb:', '');
    return mediaCache.get(keyOrUrl) || mediaCache.get(rawKey) || undefined;
  }
  return mediaCache.get(keyOrUrl) || undefined;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Saves a media asset permanently into IndexedDB as a Data URL.
 * NEVER expires (unlike temporary blob: URLs which die on page refresh).
 */
export async function saveMediaAsset(
  ownerId: string,
  slot: string,
  blobOrFile: Blob | File
): Promise<{ idbKey: string; dataUrl: string }> {
  let dataUrl: string;
  if (blobOrFile.type && blobOrFile.type.startsWith('image/')) {
    try {
      dataUrl = await compressImage(blobOrFile as File, 800, 1067, 0.82);
    } catch {
      dataUrl = await blobToDataUrl(blobOrFile);
    }
  } else {
    dataUrl = await blobToDataUrl(blobOrFile);
  }

  // Predictable, permanent key tied to the model/owner and slot
  const rawKey = `img_${ownerId}_${slot}`;
  const idbKey = `idb:${rawKey}`;

  // Store permanently in browser IndexedDB disk storage
  await putMediaBlob(rawKey, dataUrl);

  // Cache in memory for instant synchronous lookup
  mediaCache.set(rawKey, dataUrl);
  mediaCache.set(idbKey, dataUrl);

  return { idbKey, dataUrl };
}

/**
 * Loads all persistent images from IndexedDB into memory on app startup.
 * Automatically heals any broken blob: URLs or unresolved idb: keys.
 */
export async function hydrateMediaFromIdb(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    const allKeys = await listMediaKeys();
    if (!allKeys || allKeys.length === 0) return false;

    let loaded = 0;
    for (const key of allKeys) {
      if (typeof key === 'string') {
        const item = await getMediaBlob(key);
        if (item) {
          let dataUrl: string;
          if (typeof item === 'string') {
            dataUrl = item;
          } else {
            dataUrl = await blobToDataUrl(item);
          }
          mediaCache.set(key, dataUrl);
          mediaCache.set(`idb:${key}`, dataUrl);
          loaded++;
        }
      }
    }

    if (loaded > 0) {
      // Also clean up any dead blob: URLs saved in localStorage
      const saved = localStorage.getItem(STORAGE_MODELS_KEY);
      if (saved) {
        try {
          const models: CmsModel[] = JSON.parse(saved);
          let changed = false;
          for (const m of models) {
            if (m.photoUrl?.startsWith('blob:')) {
              m.photoUrl = `idb:img_${m.id}_front`;
              changed = true;
            }
            if (m.angles) {
              for (const [slot, val] of Object.entries(m.angles)) {
                if (val?.startsWith('blob:')) {
                  m.angles[slot as keyof typeof m.angles] = `idb:img_${m.id}_${slot}`;
                  changed = true;
                }
              }
            }
          }
          if (changed) {
            localStorage.setItem(STORAGE_MODELS_KEY, JSON.stringify(models));
          }
        } catch {}
      }

      window.dispatchEvent(new CustomEvent(CMS_UPDATE_EVENT, { detail: { type: 'models' } }));
      return true;
    }
  } catch (err) {
    console.warn('IndexedDB hydration warning:', err);
  }
  return false;
}

/**
 * Cleans up old uncompressed images from localStorage that caused "storage limit reached".
 */
export async function cleanLocalStorageQuota(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const saved = localStorage.getItem(STORAGE_MODELS_KEY);
    if (!saved) return;
    const models: CmsModel[] = JSON.parse(saved);
    let modified = false;

    for (const m of models) {
      // If photoUrl has large base64 or dead blob, migrate to IndexedDB
      if (m.photoUrl && (m.photoUrl.startsWith('data:') && m.photoUrl.length > 30000 || m.photoUrl.startsWith('blob:'))) {
        const rawKey = `img_${m.id}_front`;
        const idbKey = `idb:${rawKey}`;
        if (m.photoUrl.startsWith('data:')) {
          await putMediaBlob(rawKey, m.photoUrl);
          mediaCache.set(rawKey, m.photoUrl);
          mediaCache.set(idbKey, m.photoUrl);
        }
        m.photoUrl = idbKey;
        modified = true;
      }

      if (m.angles) {
        for (const [slot, val] of Object.entries(m.angles)) {
          if (val && (val.startsWith('data:') && val.length > 30000 || val.startsWith('blob:'))) {
            const rawKey = `img_${m.id}_${slot}`;
            const idbKey = `idb:${rawKey}`;
            if (val.startsWith('data:')) {
              await putMediaBlob(rawKey, val);
              mediaCache.set(rawKey, val);
              mediaCache.set(idbKey, val);
            }
            m.angles[slot as keyof typeof m.angles] = idbKey;
            modified = true;
          }
        }
      }
    }

    if (modified) {
      localStorage.setItem(STORAGE_MODELS_KEY, JSON.stringify(models));
      console.log('Cleaned up localStorage: heavy media stored permanently in IndexedDB.');
      window.dispatchEvent(new CustomEvent(CMS_UPDATE_EVENT, { detail: { type: 'models' } }));
    }
  } catch (err) {
    console.warn('Auto cleanup quota warning:', err);
  }
}

// Automatically initialize storage cleanup & hydration on script load
if (typeof window !== 'undefined') {
  cleanLocalStorageQuota().then(() => hydrateMediaFromIdb());
}

function toStorageModel(m: CmsModel): CmsModel {
  const cleanAngles: Record<string, string> = {};
  if (m.angles) {
    for (const [k, v] of Object.entries(m.angles)) {
      if (v) {
        if (v.startsWith('blob:')) {
          cleanAngles[k] = `idb:img_${m.id}_${k}`;
        } else if (v.startsWith('data:') && v.length > 35000) {
          const rawKey = `img_${m.id}_${k}`;
          putMediaBlob(rawKey, v).catch(() => {});
          mediaCache.set(rawKey, v);
          mediaCache.set(`idb:${rawKey}`, v);
          cleanAngles[k] = `idb:${rawKey}`;
        } else {
          cleanAngles[k] = v;
        }
      }
    }
  }

  let cleanPhotoUrl = m.photoUrl;
  if (cleanPhotoUrl) {
    if (cleanPhotoUrl.startsWith('blob:')) {
      cleanPhotoUrl = `idb:img_${m.id}_front`;
    } else if (cleanPhotoUrl.startsWith('data:') && cleanPhotoUrl.length > 35000) {
      const rawKey = `img_${m.id}_front`;
      putMediaBlob(rawKey, cleanPhotoUrl).catch(() => {});
      mediaCache.set(rawKey, cleanPhotoUrl);
      mediaCache.set(`idb:${rawKey}`, cleanPhotoUrl);
      cleanPhotoUrl = `idb:${rawKey}`;
    }
  }

  let cleanVideo = m.sampleVideoUrl;
  if (cleanVideo && cleanVideo.startsWith('blob:')) {
    cleanVideo = `idb:video_${m.id}`;
  }

  return {
    ...m,
    photoUrl: cleanPhotoUrl,
    angles: cleanAngles,
    sampleVideoUrl: cleanVideo,
  };
}

function toRuntimeModel(m: CmsModel): CmsModel {
  const runtimeAngles: Record<string, string> = {};
  if (m.angles) {
    for (const [k, v] of Object.entries(m.angles)) {
      if (v) {
        runtimeAngles[k] = getMediaUrl(v) || v;
      }
    }
  }

  let runtimePhotoUrl = getMediaUrl(m.photoUrl) || m.photoUrl;

  // Gracefully fallback to any valid available angle photo
  if (!runtimePhotoUrl || runtimePhotoUrl.startsWith('idb:') || runtimePhotoUrl.startsWith('blob:')) {
    runtimePhotoUrl =
      getMediaUrl(runtimeAngles.front) ||
      getMediaUrl(runtimeAngles.left) ||
      getMediaUrl(runtimeAngles.right) ||
      (runtimePhotoUrl && !runtimePhotoUrl.startsWith('blob:') && !runtimePhotoUrl.startsWith('idb:')
        ? runtimePhotoUrl
        : undefined);
  }

  let runtimeVideo = getMediaUrl(m.sampleVideoUrl) || m.sampleVideoUrl;

  return {
    ...m,
    photoUrl: runtimePhotoUrl,
    angles: runtimeAngles,
    sampleVideoUrl: runtimeVideo,
  };
}

function toStorageContent(content: SiteContent): SiteContent {
  const heroUrl = content.hero?.heroAvatarImageUrl;
  let cleanHero = heroUrl;
  if (heroUrl && heroUrl.startsWith('blob:')) {
    cleanHero = 'idb:hero_bust_centerpiece';
  } else if (heroUrl && heroUrl.startsWith('data:') && heroUrl.length > 35000) {
    const rawKey = 'hero_bust_centerpiece';
    putMediaBlob(rawKey, heroUrl).catch(() => {});
    mediaCache.set(rawKey, heroUrl);
    mediaCache.set('idb:hero_bust_centerpiece', heroUrl);
    cleanHero = 'idb:hero_bust_centerpiece';
  }
  return {
    ...content,
    hero: {
      ...content.hero,
      heroAvatarImageUrl: cleanHero,
    },
  };
}

function toRuntimeContent(content: SiteContent): SiteContent {
  const heroUrl = content.hero?.heroAvatarImageUrl;
  let runtimeHero = heroUrl;
  if (heroUrl && heroUrl.startsWith('idb:')) {
    const rawKey = heroUrl.replace('idb:', '');
    runtimeHero = mediaCache.get(heroUrl) || mediaCache.get(rawKey) || runtimeHero;
  } else if (heroUrl && heroUrl.startsWith('blob:')) {
    runtimeHero = mediaCache.get('hero_bust_centerpiece') || mediaCache.get('idb:hero_bust_centerpiece') || runtimeHero;
  }
  return {
    ...content,
    hero: {
      ...content.hero,
      heroAvatarImageUrl: runtimeHero,
    },
  };
}

// Convert blob to DataURL for immediate <img> / <audio> src compatibility
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Compress image file to a localStorage-safe JPEG Data URL while preserving crisp visual quality
export function compressImage(
  file: File,
  maxWidth = 800,
  maxHeight = 1067,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => {
        resolve(e.target?.result as string);
      };
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// =============================================================================
// CENTRAL CMS STORE API
// =============================================================================

export const cmsStore = {
  // --- Content ---
  getContent(): SiteContent {
    try {
      const saved = localStorage.getItem(STORAGE_CONTENT_KEY);
      if (saved) return toRuntimeContent(JSON.parse(saved));
    } catch {
      // ignore
    }
    return DEFAULT_SITE_CONTENT;
  },

  setContent(newContent: SiteContent): void {
    try {
      const storageContent = toStorageContent(newContent);
      localStorage.setItem(STORAGE_CONTENT_KEY, JSON.stringify(storageContent));
      window.dispatchEvent(new CustomEvent(CMS_UPDATE_EVENT, { detail: { type: 'content' } }));
    } catch (err) {
      console.error('Error saving CMS content:', err);
    }
  },

  updateContent(partial: Partial<SiteContent>): void {
    const current = this.getContent();
    this.setContent({ ...current, ...partial });
  },

  // --- Models ---
  getModels(): CmsModel[] {
    try {
      const saved = localStorage.getItem(STORAGE_MODELS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(toRuntimeModel);
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_CMS_MODELS;
  },

  getModelBySlug(slug: string): CmsModel | undefined {
    return this.getModels().find((m) => m.slug === slug || m.id === slug);
  },

  getModelById(id: string): CmsModel | undefined {
    return this.getModels().find((m) => m.id === id || m.slug === id);
  },

  setModels(models: CmsModel[]): void {
    try {
      const storageModels = models.map(toStorageModel);
      localStorage.setItem(STORAGE_MODELS_KEY, JSON.stringify(storageModels));
      window.dispatchEvent(new CustomEvent(CMS_UPDATE_EVENT, { detail: { type: 'models' } }));
    } catch (err) {
      console.warn('Storage quota issue, stripping heavy data URLs to IndexedDB...');
      try {
        const emergencyModels = models.map((m) => {
          const cleanAngles: Record<string, string> = {};
          if (m.angles) {
            for (const [slot, val] of Object.entries(m.angles)) {
              if (val) cleanAngles[slot] = val.startsWith('data:') ? `idb:img_${m.id}_${slot}` : val;
            }
          }
          return {
            ...m,
            photoUrl: m.photoUrl?.startsWith('data:') ? `idb:img_${m.id}_front` : m.photoUrl,
            angles: cleanAngles,
          };
        });
        localStorage.setItem(STORAGE_MODELS_KEY, JSON.stringify(emergencyModels));
        window.dispatchEvent(new CustomEvent(CMS_UPDATE_EVENT, { detail: { type: 'models' } }));
      } catch (fatalErr) {
        console.error('Fatal error saving models:', fatalErr);
      }
    }
  },

  saveModel(model: CmsModel): void {
    const models = this.getModels();
    const idx = models.findIndex((m) => m.id === model.id);
    if (idx >= 0) {
      models[idx] = model;
    } else {
      models.push(model);
    }
    this.setModels(models);
    if (isSupabaseConfigured) {
      supabaseService.upsertModel(model);
    }
  },

  deleteModel(id: string): void {
    const models = this.getModels().filter((m) => m.id !== id);
    this.setModels(models);
    if (isSupabaseConfigured) {
      supabaseService.deleteModel(id);
    }
  },

  // --- Backup / Export / Import / Reset ---
  resetToDefaults(): void {
    try {
      localStorage.removeItem(STORAGE_CONTENT_KEY);
      localStorage.removeItem(STORAGE_MODELS_KEY);
      window.dispatchEvent(new CustomEvent(CMS_UPDATE_EVENT, { detail: { type: 'all' } }));
    } catch (err) {
      console.error('Error resetting CMS store:', err);
    }
  },

  exportConfigJson(): string {
    const data = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      siteContent: this.getContent(),
      models: this.getModels(),
    };
    return JSON.stringify(data, null, 2);
  },

  importConfigJson(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      if (data.siteContent) {
        this.setContent(data.siteContent);
      }
      if (Array.isArray(data.models)) {
        this.setModels(data.models);
      }
      return true;
    } catch (err) {
      console.error('Failed to import CMS JSON:', err);
      return false;
    }
  },
};

// =============================================================================
// REACT HOOKS
// =============================================================================

export function useCmsContent(): [SiteContent, (content: SiteContent) => void] {
  const [content, setContentState] = useState<SiteContent>(() => cmsStore.getContent());

  useEffect(() => {
    const handleUpdate = () => {
      setContentState(cmsStore.getContent());
    };
    window.addEventListener(CMS_UPDATE_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener(CMS_UPDATE_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const setContent = (newContent: SiteContent) => {
    cmsStore.setContent(newContent);
    setContentState(newContent);
  };

  return [content, setContent];
}

export function useCmsModels(): [CmsModel[], (models: CmsModel[]) => void] {
  const [models, setModelsState] = useState<CmsModel[]>(() => cmsStore.getModels());

  useEffect(() => {
    let isMounted = true;

    // Immediately hydrate any media assets from IndexedDB
    hydrateMediaFromIdb().then((hydrated) => {
      if (isMounted && hydrated) {
        setModelsState(cmsStore.getModels());
      }
    });

    if (isSupabaseConfigured) {
      supabaseService.getModels().then((remoteModels) => {
        if (isMounted && remoteModels && remoteModels.length > 0) {
          const currentLocal = cmsStore.getModels();
          const merged = remoteModels.map((remote) => {
            const local = currentLocal.find((l) => l.id === remote.id);
            if (!local) return remote;
            return {
              ...local,
              ...remote,
              photoUrl: remote.photoUrl || local.photoUrl,
              angles: {
                ...(local.angles || {}),
                ...(remote.angles || {}),
              },
            };
          });
          cmsStore.setModels(merged);
          setModelsState(merged);
        }
      });
    }

    const handleUpdate = () => {
      setModelsState(cmsStore.getModels());
    };
    window.addEventListener(CMS_UPDATE_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener(CMS_UPDATE_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const setModels = (newModels: CmsModel[]) => {
    cmsStore.setModels(newModels);
    setModelsState(newModels);
    if (isSupabaseConfigured) {
      newModels.forEach((m) => supabaseService.upsertModel(m));
    }
  };

  return [models, setModels];
}
