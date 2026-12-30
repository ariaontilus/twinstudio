/**
 * Supabase Storage-Optimized Client Service
 * Interacts directly with Supabase PostgREST API using standard browser fetch.
 * Storing only text metadata & JSON configurations to minimize Supabase storage footprint.
 */

import { CmsModel } from '../lib/cmsStore';

const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

interface SupabaseResponse<T> {
  data: T | null;
  error: string | null;
}

async function supabaseFetch<T>(endpoint: string, options: RequestInit = {}): Promise<SupabaseResponse<T>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Supabase credentials not configured' };
  }

  try {
    const url = `${SUPABASE_URL}/rest/v1/${endpoint}`;
    const headers = {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      ...(options.headers || {}),
    };

    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      const errText = await res.text();
      return { data: null, error: errText || `Error ${res.status}` };
    }

    const data = await res.json();
    return { data, error: null };
  } catch (err: any) {
    return { data: null, error: err.message || 'Network error' };
  }
}

function toSnakeCase(model: Partial<CmsModel>): any {
  const {
    creatorNumber,
    photoUrl,
    voiceSamples,
    voiceIds,
    sampleVideoUrl,
    characterPrompt,
    ...rest
  } = model as any;

  return {
    ...rest,
    ...(creatorNumber !== undefined && { creator_number: creatorNumber }),
    ...(photoUrl !== undefined && { photo_url: photoUrl }),
    ...(voiceSamples !== undefined && { voice_samples: voiceSamples }),
    ...(voiceIds !== undefined && { voice_ids: voiceIds }),
    ...(sampleVideoUrl !== undefined && { sample_video_url: sampleVideoUrl }),
    ...(characterPrompt !== undefined && { character_prompt: characterPrompt }),
  };
}

function toCamelCase(record: any): CmsModel {
  const {
    creator_number,
    photo_url,
    voice_samples,
    voice_ids,
    sample_video_url,
    character_prompt,
    created_at,
    ...rest
  } = record;

  return {
    ...rest,
    creatorNumber: creator_number || rest.creatorNumber || '',
    photoUrl: photo_url || rest.photoUrl,
    voiceSamples: voice_samples || rest.voiceSamples || {},
    voiceIds: voice_ids || rest.voiceIds || {},
    sampleVideoUrl: sample_video_url || rest.sampleVideoUrl,
    characterPrompt: character_prompt || rest.characterPrompt,
  };
}

export const supabaseService = {
  /**
   * Fetch all published creator models from Supabase
   */
  async getModels(): Promise<CmsModel[] | null> {
    const res = await supabaseFetch<any[]>('twinstudio_models?select=*&order=created_at.asc');
    if (res.error || !res.data) {
      return null;
    }
    return res.data.map(toCamelCase);
  },

  /**
   * Upsert a creator model's metadata into Supabase
   */
  async upsertModel(model: Partial<CmsModel>): Promise<boolean> {
    const dbPayload = toSnakeCase(model);
    const res = await supabaseFetch('twinstudio_models', {
      method: 'POST',
      headers: {
        'Prefer': 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify(dbPayload),
    });
    return !res.error;
  },

  /**
   * Delete a creator model from Supabase
   */
  async deleteModel(id: string): Promise<boolean> {
    const res = await supabaseFetch(`twinstudio_models?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return !res.error;
  },

  /**
   * Save private custom twin metadata (name, user_id, brand, specs only - no media files)
   */
  async saveUserTwinMetadata(twin: { id: string; user_id: string; name: string; brand_channel: string; specs?: any }): Promise<boolean> {
    const res = await supabaseFetch('twinstudio_user_twins', {
      method: 'POST',
      headers: {
        'Prefer': 'resolution=merge-duplicates',
      },
      body: JSON.stringify(twin),
    });
    return !res.error;
  },

  /**
   * Fetch user's private custom twins from Supabase
   */
  async getUserTwins(userId: string): Promise<any[] | null> {
    const res = await supabaseFetch<any[]>(
      `twinstudio_user_twins?user_id=eq.${encodeURIComponent(userId)}&order=created_at.desc`
    );
    if (res.error || !res.data) return null;
    return res.data;
  },
};
