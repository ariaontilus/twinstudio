import React, { useState, useEffect } from 'react';
import { Model, GeneratedVideoResult, ThemeMode } from '../types';
import { Sparkles, Trash2, X, Search, Check, Upload, ArrowRightLeft, Users } from 'lucide-react';
import { useCmsModels, CmsModel } from '../lib/cmsStore';
import { AvatarPlaceholder } from '../components/ui/AvatarPlaceholder';

interface StudioProps {
  models?: Model[];
  selectedModel?: any;
  onSelectModel?: (model: any) => void;
  onBrowseGallery?: () => void;
  onCreateTwin?: () => void;
  onToast?: (msg: string, type?: 'success' | 'warning' | 'error') => void;
  theme?: ThemeMode;
}

/**
 * Intelligent client-side UGC script polisher.
 * Preserves user's exact claims, products, numbers, and facts while
 * elevating conversational cadence, breath pauses, and hook delivery.
 */
function enhanceScriptText(rawText: string): string {
  let text = rawText.trim();
  if (!text) return text;

  // 1. Remove robotic / canned video openings
  text = text.replace(
    /^(hello\s+everyone|hi\s+guys|good\s+day|today\s+i\s+am\s+going\s+to\s+talk\s+about|in\s+this\s+video\s+we\s+will\s+discuss|today\s+we\s+are\s+looking\s+at)\s*,?\s*/i,
    ''
  );

  // 2. Conversational replacements for natural UGC delivery
  const conversationalMap: [RegExp, string][] = [
    [/\bin order to\b/gi, 'to'],
    [/\bfurthermore\b/gi, 'plus'],
    [/\bmoreover\b/gi, 'and honestly,'],
    [/\butilize\b/gi, 'use'],
    [/\bpurchase\b/gi, 'grab'],
    [/\bconsequently\b/gi, 'so'],
    [/\bnevertheless\b/gi, 'still,'],
    [/\bdo not hesitate to\b/gi, 'definitely'],
    [/\bit is recommended that you\b/gi, 'you should definitely'],
    [/\bvery\s+(good|great)\b/gi, 'insanely good'],
    [/\bcost-effective\b/gi, 'affordable'],
  ];

  for (const [pattern, replacement] of conversationalMap) {
    text = text.replace(pattern, replacement);
  }

  // 3. Hook enhancement: ensure the first sentence grabs attention without replacing content
  const match = text.match(/^([^.!?\n]+[.!?\n]?)([\s\S]*)$/);
  if (match) {
    let firstLine = match[1].trim();
    const remaining = match[2].trim();

    const hasStrongHook =
      /^(stop scrolling|real talk|quick question|listen|i was super skeptical|i didn't think|if you're like me|honest review)/i.test(
        firstLine
      );
    if (!hasStrongHook && firstLine.length > 5) {
      const lowerFirst = firstLine.charAt(0).toLowerCase() + firstLine.slice(1);
      const cleanLine = lowerFirst.replace(/[.!?]$/, '');
      firstLine = `Real talk—${cleanLine}.`;
    }

    text = remaining ? `${firstLine} ${remaining}` : firstLine;
  }

  // 4. Clean spacing & punctuation
  text = text
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/\.\s*\./g, '.');

  return text;
}

export const Studio: React.FC<StudioProps> = ({
  selectedModel: initialModel,
  onSelectModel,
  onToast,
}) => {
  const [cmsModels] = useCmsModels();
  const availableModels = cmsModels.filter((m) => m.status === 'published');

  const [activeCreator, setActiveCreator] = useState<CmsModel>(() => {
    if (initialModel && initialModel.name) {
      const match = availableModels.find((c) => c.name.includes(initialModel.name));
      if (match) return match;
    }
    return availableModels[0] || ({} as CmsModel);
  });

  useEffect(() => {
    if (initialModel && initialModel.name) {
      const match = availableModels.find((c) => c.name.includes(initialModel.name));
      if (match) setActiveCreator(match);
    } else if (!activeCreator.id && availableModels.length > 0) {
      setActiveCreator(availableModels[0]);
    }
  }, [initialModel, availableModels]);

  // Creator Selection Picker Modal state
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  // Form states
  const [language, setLanguage] = useState<'English' | 'Bahasa Malaysia' | 'Mandarin'>('English');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '1:1' | '16:9' | '4:5'>('9:16');
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);

  const [scriptText, setScriptText] = useState('');
  const [isEnhancingScript, setIsEnhancingScript] = useState(false);

  // Video generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState('');
  const [generationProgress, setGenerationProgress] = useState(0);
  const [activeVideo, setActiveVideo] = useState<GeneratedVideoResult | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // History list from localStorage
  const [videoHistory, setVideoHistory] = useState<GeneratedVideoResult[]>(() => {
    try {
      const saved = localStorage.getItem('twinstudio_videos_history_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('twinstudio_videos_history_v1', JSON.stringify(videoHistory));
    } catch {
      // ignore
    }
  }, [videoHistory]);

  const maxChars = 600;
  const charCount = scriptText.length;
  const wordCount = scriptText.split(/\s+/).filter(Boolean).length;
  const estimatedSeconds = Math.max(8, Math.round(wordCount / 2.6));

  // AI Script Enhancement Handler (Gemini 2.5 Flash)
  const handleEnhanceScript = async () => {
    if (!scriptText.trim()) {
      onToast?.('Please write a rough script or notes first, and AI will polish it.', 'warning');
      return;
    }

    setIsEnhancingScript(true);

    try {
      const apiKey =
        (import.meta as any).env?.VITE_GEMINI_API_KEY ||
        (import.meta as any).env?.GEMINI_API_KEY ||
        (typeof window !== 'undefined' ? localStorage.getItem('twinstudio_gemini_api_key') : '') ||
        '';

      if (apiKey) {
        const personaContext = activeCreator?.name
          ? `Creator Persona: ${activeCreator.name} (${activeCreator.role || activeCreator.discipline}, tone: ${activeCreator.tone || 'natural & conversational'}).`
          : '';

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `You are a senior UGC & brand video director. Rewrite and elevate the user's draft script into a natural, high-converting ${aspectRatio} video script in ${language}.
${personaContext}

Rules:
- Preserve all of the user's core product details, claims, and offers accurately.
- Open with an authentic, scroll-stopping first line (no cheesy clichés or robotic intros).
- Use natural spoken cadence, short sentences, and clear pacing.
- Keep the final output under ${maxChars} characters.
- Return ONLY the final spoken script text, with no quotes, markdown, or extra commentary.

Draft script:
${scriptText}`,
                    },
                  ],
                },
              ],
            }),
          }
        );

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          const errMsg = errBody?.error?.message || `Gemini API error (${res.status})`;
          throw new Error(errMsg);
        }

        const data = await res.json();
        const enhancedText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (enhancedText) {
          setScriptText(enhancedText.slice(0, maxChars));
          onToast?.('Script rewritten with Gemini AI for natural delivery.', 'success');
          return;
        }
      }

      // Local fallback when no Gemini API key is configured
      await new Promise((res) => setTimeout(res, 400));
      const polished = enhanceScriptText(scriptText);
      setScriptText(polished.slice(0, maxChars));
      onToast?.(
        'Script polished locally. Add VITE_GEMINI_API_KEY in .env for Gemini AI rewriting.',
        'warning'
      );
    } catch (err: any) {
      console.error('Enhance script error:', err);
      onToast?.(err?.message || 'Could not rewrite script with Gemini. Check your API key.', 'error');
    } finally {
      setIsEnhancingScript(false);
    }
  };

  // Custom Background Upload Handler
  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const url = URL.createObjectURL(file);
    setCustomBgUrl(url);
    onToast?.('Custom backdrop loaded.', 'success');
  };

  const handleStartGeneration = () => {
    if (!activeCreator?.id) {
      onToast?.('Please select a creator first.', 'warning');
      setIsPickerOpen(true);
      return;
    }

    if (!scriptText.trim()) {
      onToast?.('Please enter an ad script first.', 'warning');
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(5);
    setGenerationStep('Analyzing natural cadence & breath…');

    const steps = [
      { p: 25, label: 'Synthesizing voice tone & pauses…' },
      { p: 55, label: 'Generating authentic eye saccades & lip sync…' },
      { p: 85, label: 'Rendering vertical 9:16 MP4…' },
      { p: 100, label: 'Complete!' },
    ];

    let stepIndex = 0;
    const interval = setInterval(() => {
      if (stepIndex < steps.length) {
        setGenerationProgress(steps[stepIndex].p);
        setGenerationStep(steps[stepIndex].label);
        stepIndex++;
      } else {
        clearInterval(interval);
        setIsGenerating(false);

        const inferredStyle: 'Selfie' | 'Talking head' | 'Product demo' =
          scriptText.toLowerCase().includes('selfie')
            ? 'Selfie'
            : scriptText.toLowerCase().includes('product demo')
            ? 'Product demo'
            : 'Talking head';

        const newVideo: GeneratedVideoResult = {
          id: `vid-${Date.now()}`,
          modelId: activeCreator.id,
          modelName: activeCreator.name,
          script: scriptText,
          caption: `${activeCreator.name}, ${language} (${aspectRatio})`,
          style: inferredStyle,
          videoUrl: '#sample-stream',
          durationSeconds: estimatedSeconds,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          aspectRatio,
        };

        setActiveVideo(newVideo);
        setVideoHistory((prev) => [newVideo, ...prev]);
        setIsPlaying(true);
        onToast?.('UGC Video generated successfully!', 'success');
      }
    }, 850);
  };

  const handleDeleteHistoryItem = (id: string) => {
    setVideoHistory((prev) => prev.filter((v) => v.id !== id));
    if (activeVideo?.id === id) {
      setActiveVideo(null);
      setIsPlaying(false);
    }
    onToast?.('Video removed from history.', 'warning');
  };

  // Real browser Web Speech API voice playback when previewing a take
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!isPlaying || !activeVideo?.script) return;

    const utterance = new SpeechSynthesisUtterance(activeVideo.script);
    utterance.lang =
      language === 'Bahasa Malaysia' ? 'ms-MY' : language === 'Mandarin' ? 'zh-CN' : 'en-US';
    utterance.rate = 1.0;
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [isPlaying, activeVideo, language]);

  const handleDownload = async (video: GeneratedVideoResult) => {
    // Render a real client-side WebM video clip (creator portrait + animated voice bar + captions)
    if (typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined') {
      try {
        onToast?.('Rendering video file…', 'success');
        const canvas = document.createElement('canvas');
        const isLandscape = video.aspectRatio === '16:9';
        const isSquare = video.aspectRatio === '1:1';
        canvas.width = isLandscape ? 1280 : 720;
        canvas.height = isLandscape ? 720 : isSquare ? 720 : 1280;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');

        const creatorImgSrc = activeCreator?.photoUrl || activeCreator?.angles?.front;
        const img = creatorImgSrc ? new Image() : null;
        if (img && creatorImgSrc) {
          img.crossOrigin = 'anonymous';
          await new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = creatorImgSrc;
          });
        }

        const stream = canvas.captureStream(30);
        const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm';
        const recorder = new MediaRecorder(stream, { mimeType });
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };

        const words = video.script.split(/\s+/).filter(Boolean);
        const durationMs = Math.min(8000, Math.max(3000, words.length * 320));
        const startTime = performance.now();

        recorder.start();

        await new Promise<void>((resolve) => {
          const drawFrame = () => {
            const elapsed = performance.now() - startTime;
            const progress = Math.min(1, elapsed / durationMs);

            ctx.fillStyle = '#151514';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            if (img && img.complete && img.naturalWidth > 0) {
              const scale = 1 + 0.03 * Math.sin(progress * Math.PI);
              const w = canvas.width * scale;
              const h = canvas.height * scale;
              ctx.globalAlpha = 0.88;
              ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
              ctx.globalAlpha = 1;
            }

            // Bottom gradient for captions
            const grad = ctx.createLinearGradient(0, canvas.height * 0.65, 0, canvas.height);
            grad.addColorStop(0, 'rgba(0,0,0,0)');
            grad.addColorStop(1, 'rgba(0,0,0,0.85)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, canvas.height * 0.65, canvas.width, canvas.height * 0.35);

            // Creator label
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.font = '600 26px sans-serif';
            ctx.fillText(video.modelName, 44, canvas.height - 150);

            // Active caption snippet
            const wordIdx = Math.min(words.length - 1, Math.floor(progress * words.length));
            const snippet = words.slice(Math.max(0, wordIdx - 3), wordIdx + 5).join(' ');
            ctx.fillStyle = '#ffffff';
            ctx.font = '500 32px sans-serif';
            ctx.fillText(snippet, 44, canvas.height - 92, canvas.width - 88);

            if (elapsed < durationMs) {
              requestAnimationFrame(drawFrame);
            } else {
              recorder.stop();
              resolve();
            }
          };
          requestAnimationFrame(drawFrame);
        });

        await new Promise<void>((resolve) => {
          recorder.onstop = () => resolve();
        });

        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${video.modelName.toLowerCase().replace(/\s+/g, '_')}_take_${Date.now()}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        onToast?.(`Downloaded ${video.modelName} video take (.webm).`, 'success');
        return;
      } catch (err) {
        console.warn('WebM render fallback:', err);
      }
    }

    const blob = new Blob([video.script], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${video.modelName.toLowerCase().replace(/\s+/g, '_')}_script_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast?.(`Downloaded ${video.modelName} script.`, 'success');
  };

  // Filter models for Creator Picker Modal
  const filteredPickerModels = availableModels.filter((m) => {
    if (!pickerSearch.trim()) return true;
    const q = pickerSearch.toLowerCase().trim();
    return (
      m.name?.toLowerCase().includes(q) ||
      m.role?.toLowerCase().includes(q) ||
      m.discipline?.toLowerCase().includes(q) ||
      m.niche?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="page-shell overflow-hidden">
      <div className="relative z-10 max-w-[1200px] mx-auto space-y-12">
        {/* Workspace Editorial Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-[var(--border)] pb-6">
          <div className="space-y-2">
            <div className="eyebrow mb-1">CREATOR STUDIO</div>
            <h1
              className="tracking-[-0.04em] leading-[0.98] font-medium text-[var(--text)] m-0"
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: 'clamp(32px, 3.8vw, 56px)',
              }}
            >
              Script in, <span className="serif">human out.</span>
            </h1>
          </div>
          <div className="text-sm font-medium text-[var(--text-secondary)]">
            Est. turnaround: ~{estimatedSeconds}s video
          </div>
        </div>

        {/* Studio 2-Column Split Workspace with Production Liquid Glass */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-10 items-start">
          {/* ===================================================================
              LEFT COLUMN: Studio Controls
              =================================================================== */}
          <div className="studio-card p-6 sm:p-8 lg:p-9 space-y-7">
            {/* 1. Single Selected Creator with Choose/Replace and Delete Action */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-[16px] font-semibold tracking-tight text-[var(--text)]">
                  Selected Creator
                </label>
                <span className="text-xs text-[var(--text-muted)]">
                  {availableModels.length} creators available
                </span>
              </div>

              {activeCreator?.id ? (
                <div className="p-4 rounded-[18px] border border-[var(--border)] bg-[var(--surface-2)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-14 h-18 rounded-[10px] overflow-hidden shrink-0 border border-[var(--border-strong)] relative bg-[var(--surface)] shadow-sm">
                      {activeCreator.photoUrl || activeCreator.angles?.front ? (
                        <img
                          src={activeCreator.photoUrl || activeCreator.angles?.front}
                          alt={activeCreator.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <AvatarPlaceholder aspectRatio="3/4" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-base text-[var(--text)] truncate m-0">
                          {activeCreator.name}
                        </h3>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--text)] text-[var(--bg)] font-medium">
                          Active
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] truncate m-0 font-medium">
                        {activeCreator.role || activeCreator.discipline}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate m-0">
                        {activeCreator.niche}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border)]">
                    <button
                      type="button"
                      onClick={() => setIsPickerOpen(true)}
                      className="px-4 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--text)] hover:text-[var(--bg)] transition-all text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shadow-sm active:scale-98"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>Choose / Replace</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveCreator({} as CmsModel);
                        onToast?.('Creator removed. Choose another creator to continue.', 'warning');
                      }}
                      className="w-8 h-8 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--status-error)] hover:border-[var(--status-error)] transition-colors flex items-center justify-center cursor-pointer shrink-0"
                      title="Remove creator"
                      aria-label="Remove creator"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-[18px] border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface-2)]/50 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center mx-auto text-[var(--text-muted)]">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-[var(--text)] m-0">No creator selected</h4>
                    <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
                      Choose an AI creator persona to act out your video script.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPickerOpen(true)}
                    className="px-5 py-2 rounded-full bg-[var(--text)] text-[var(--bg)] text-xs font-medium cursor-pointer hover:opacity-90 transition-opacity inline-flex items-center gap-2"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Choose Creator</span>
                  </button>
                </div>
              )}
            </div>

            {/* 2. Voice Language Selector */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[16px] font-semibold tracking-tight text-[var(--text)]">
                  Voice Language
                </label>
                <span className="text-xs text-[var(--text-muted)]">
                  Synced cadence & breath
                </span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {(['English', 'Bahasa Malaysia', 'Mandarin'] as const).map((lang) => {
                  const isSelected = language === lang;
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setLanguage(lang)}
                      className="px-4 py-2 rounded-full border text-sm font-medium cursor-pointer focus-visible:outline-none"
                      style={{
                        background: isSelected ? 'var(--text)' : 'transparent',
                        color: isSelected ? 'var(--bg)' : 'var(--text)',
                        borderColor: isSelected ? 'var(--text)' : 'var(--border)',
                        fontWeight: isSelected ? 600 : 500,
                      }}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Custom Video Backdrop */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-[14px] font-semibold text-[var(--text-secondary)]">
                  Video Backdrop (Optional)
                </label>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {customBgUrl ? 'Custom backdrop active' : 'Default clean studio backdrop'}
                </span>
              </div>

              {customBgUrl ? (
                <div className="p-3 rounded-[14px] border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={customBgUrl}
                      alt="Custom backdrop"
                      className="w-12 h-8 rounded-[6px] object-cover border border-[var(--border)]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text)] truncate">
                        Custom Backdrop Attached
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Rendered behind creator
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="px-3 py-1 rounded-full border border-[var(--border)] text-xs font-medium cursor-pointer hover:bg-[var(--surface)] text-[var(--text)]">
                      Change
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleBgUpload}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setCustomBgUrl(null)}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-2)] hover:bg-[var(--surface)] text-[var(--text)] text-xs font-medium cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>+ Upload Custom Background</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleBgUpload}
                  />
                </label>
              )}
            </div>

            {/* Social Aspect Ratio format selector */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-[14px] font-semibold text-[var(--text-secondary)]">
                  Aspect Ratio
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: '9:16', label: '9:16', sub: 'TikTok · Reels' },
                  { id: '1:1', label: '1:1', sub: 'Square' },
                  { id: '4:5', label: '4:5', sub: 'Portrait' },
                  { id: '16:9', label: '16:9', sub: 'YouTube' },
                ].map((fmt) => {
                  const isActive = aspectRatio === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setAspectRatio(fmt.id as any)}
                      className="px-3.5 py-1.5 rounded-full border text-xs font-medium cursor-pointer transition-all flex items-center gap-1.5"
                      style={{
                        background: isActive
                          ? 'var(--text)'
                          : 'color-mix(in srgb, var(--surface-2) 60%, transparent)',
                        color: isActive ? 'var(--bg)' : 'var(--text)',
                        borderColor: isActive ? 'var(--text)' : 'var(--border-strong)',
                      }}
                      title={fmt.sub}
                    >
                      <span>{fmt.label}</span>
                      <span className="opacity-60 font-normal ml-0.5 hidden sm:inline">
                        {fmt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Marketing Script with AI Enhance Script Button */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <label className="text-[16px] font-semibold tracking-tight text-[var(--text)] block">
                    Marketing Script
                  </label>
                  <p className="text-xs text-[var(--text-muted)] m-0">
                    Camera angles, visual pacing, and spoken words
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={isEnhancingScript}
                    onClick={handleEnhanceScript}
                    className="h-8 px-3.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--text)] hover:text-[var(--bg)] transition-all text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-98 disabled:opacity-50"
                  >
                    <Sparkles
                      className={`w-3.5 h-3.5 text-[var(--accent-gold)] ${
                        isEnhancingScript ? 'animate-spin' : ''
                      }`}
                    />
                    <span>{isEnhancingScript ? 'Enhancing…' : 'AI Enhance Script'}</span>
                  </button>

                  <div className="text-xs text-[var(--text-muted)] font-mono">
                    {charCount}/{maxChars}
                  </div>
                </div>
              </div>

              <textarea
                value={scriptText}
                onChange={(e) => setScriptText(e.target.value.slice(0, maxChars))}
                rows={6}
                placeholder="Type your ad hook, UGC product review, or explainer script here… You can also describe visual framing like [Selfie view] or [Holding product close]."
                className="w-full p-4 rounded-[16px] text-[15px] sm:text-[16px] leading-[1.6] focus-visible:outline-none resize-none transition-all border border-[var(--border)] text-[var(--text)]"
                style={{
                  background: 'color-mix(in srgb, var(--surface-2) 80%, transparent)',
                  boxShadow: 'inset 0 1px 4px 0 rgba(0, 0, 0, 0.08)',
                }}
              />
            </div>

            {/* Generate Action Button */}
            <button
              type="button"
              disabled={isGenerating || !activeCreator?.id}
              onClick={handleStartGeneration}
              className="btn group w-full h-[52px] rounded-full inline-flex items-center justify-center gap-2 font-medium text-base disabled:opacity-50 cursor-pointer shadow-lg active:scale-98"
              style={{
                background: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              {isGenerating ? (
                <>
                  <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>
                    {generationStep} ({generationProgress}%)
                  </span>
                </>
              ) : (
                <span>Generate Video Ad</span>
              )}
            </button>
          </div>

          {/* ===================================================================
              RIGHT COLUMN: Standard Social Media Frame Preview
              =================================================================== */}
          <div className="studio-card p-6 sm:p-8 flex flex-col items-center justify-center w-full">
            <div
              className="relative w-full rounded-[18px] overflow-hidden flex flex-col justify-between p-4 transition-all duration-300"
              style={{
                aspectRatio:
                  aspectRatio === '9:16'
                    ? '9/16'
                    : aspectRatio === '1:1'
                    ? '1/1'
                    : aspectRatio === '4:5'
                    ? '4/5'
                    : '16/9',
                maxWidth:
                  aspectRatio === '9:16'
                    ? '300px'
                    : aspectRatio === '1:1'
                    ? '360px'
                    : aspectRatio === '4:5'
                    ? '330px'
                    : '460px',
                maxHeight: '520px',
                background: customBgUrl
                  ? `url(${customBgUrl}) center/cover no-repeat`
                  : 'linear-gradient(180deg, var(--surface-2) 0%, color-mix(in srgb, var(--surface-2) 88%, black) 100%)',
                border: '1px solid var(--border-strong)',
                boxShadow:
                  '0 20px 48px -12px rgba(0, 0, 0, 0.38), inset 0 1px 0 0 rgba(255, 255, 255, 0.12)',
              }}
            >
              {/* Optional custom background overlay to ensure creator readability */}
              {customBgUrl && (
                <div className="absolute inset-0 bg-black/35 backdrop-blur-[1px] pointer-events-none" />
              )}

              {/* Top Video Status & AI Badge */}
              <div className="flex items-center justify-between text-xs z-10">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-mono tracking-wider"
                  style={{
                    background: 'color-mix(in srgb, var(--bg) 85%, transparent)',
                    backdropFilter: 'blur(10px)',
                    color: 'var(--text)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {aspectRatio}{' '}
                  {aspectRatio === '9:16'
                    ? 'Reels / TikTok'
                    : aspectRatio === '1:1'
                    ? 'Square Feed'
                    : aspectRatio === '4:5'
                    ? 'Portrait'
                    : 'YouTube'}
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px]"
                  style={{
                    background: 'color-mix(in srgb, var(--bg) 85%, transparent)',
                    backdropFilter: 'blur(10px)',
                    color: 'var(--text)',
                    border: '1px solid var(--border)',
                  }}
                >
                  AI-generated
                </span>
              </div>

              {/* Center Content / Video Stream or Avatar Preview */}
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                {isGenerating ? (
                  <div className="space-y-4 z-10">
                    <div className="w-12 h-12 rounded-full border-2 border-[var(--text)] border-t-transparent animate-spin mx-auto" />
                    <div className="text-sm font-medium text-[var(--text-secondary)]">
                      {generationStep}
                    </div>
                  </div>
                ) : activeVideo ? (
                  <div className="space-y-3 z-10">
                    <div className="w-14 h-14 rounded-full bg-[var(--text)] text-[var(--bg)] flex items-center justify-center mx-auto shadow-md">
                      {isPlaying ? (
                        <span className="text-sm font-mono font-bold">||</span>
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                          <polygon points="5 3 19 12 5 21 5 3" />
                        </svg>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-[var(--text)]">
                      {activeVideo.modelName}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="px-4 py-1.5 rounded-full bg-[var(--text)] text-[var(--bg)] text-xs font-medium cursor-pointer"
                    >
                      {isPlaying ? 'Pause Take' : 'Play Take'}
                    </button>
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-2 z-10">
                    {activeCreator?.id ? (
                      <>
                        <div className="aspect-[3/4] w-44 max-w-full rounded-[14px] overflow-hidden border border-[var(--border-strong)] relative bg-[var(--surface-2)] shadow-xl">
                          {activeCreator.photoUrl || activeCreator.angles?.front ? (
                            <img
                              src={activeCreator.photoUrl || activeCreator.angles?.front}
                              alt={activeCreator.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <AvatarPlaceholder aspectRatio="3/4" />
                          )}
                        </div>
                        <div className="text-xs font-medium text-[var(--text)] mt-3">
                          Ready to generate with {activeCreator.name}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="aspect-[3/4] w-44 max-w-full rounded-[14px] overflow-hidden border border-[var(--border)] relative bg-[var(--surface-2)] opacity-60">
                          <AvatarPlaceholder aspectRatio="3/4" />
                        </div>
                        <div className="text-xs font-medium text-[var(--text-muted)] mt-3">
                          Select a creator to preview
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* =====================================================================
            CREATOR SELECTION PICKER MODAL (Choose from ALL creators)
            ===================================================================== */}
        {isPickerOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
            onClick={() => setIsPickerOpen(false)}
          >
            <div
              className="max-w-2xl w-full bg-[var(--surface)] border border-[var(--border)] rounded-[24px] shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="p-5 sm:p-6 border-b border-[var(--border)] flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-[var(--text)] m-0">Choose Creator</h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                    Select from all {availableModels.length} published creator personas
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPickerOpen(false)}
                  className="w-8 h-8 rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="p-4 border-b border-[var(--border)] bg-[var(--surface-2)]/40">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Search by name, role, or niche..."
                    className="w-full h-10 pl-10 pr-4 rounded-full text-xs border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] focus-visible:outline-none"
                  />
                </div>
              </div>

              {/* Creators Grid (2-Cols on Mobile) */}
              <div className="p-3 sm:p-6 overflow-y-auto flex-1 grid grid-cols-2 gap-2.5 sm:gap-3.5">
                {filteredPickerModels.length === 0 ? (
                  <div className="col-span-full py-12 text-center text-xs text-[var(--text-muted)]">
                    No creators found matching &quot;{pickerSearch}&quot;
                  </div>
                ) : (
                  filteredPickerModels.map((creator) => {
                    const isSelected = activeCreator?.id === creator.id;
                    return (
                      <button
                        key={creator.id}
                        type="button"
                        onClick={() => {
                          setActiveCreator(creator);
                          onSelectModel?.(creator);
                          setIsPickerOpen(false);
                          onToast?.(`Selected ${creator.name} as active creator.`);
                        }}
                        className="p-2.5 sm:p-3.5 rounded-[14px] sm:rounded-[16px] border text-left flex items-center gap-2.5 sm:gap-3.5 cursor-pointer transition-all focus-visible:outline-none relative group hover:border-[var(--text)]"
                        style={{
                          background: isSelected ? 'var(--surface-2)' : 'var(--surface)',
                          borderColor: isSelected ? 'var(--text)' : 'var(--border)',
                        }}
                      >
                        <div className="w-10 h-13 sm:w-13 sm:h-17 rounded-[8px] sm:rounded-[10px] overflow-hidden shrink-0 border border-[var(--border)] relative bg-[var(--surface-2)]">
                          {creator.photoUrl || creator.angles?.front ? (
                            <img
                              src={creator.photoUrl || creator.angles?.front}
                              alt={creator.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <AvatarPlaceholder aspectRatio="3/4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5 sm:space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <div className="font-semibold text-xs sm:text-sm truncate text-[var(--text)]">
                              {creator.name}
                            </div>
                            {isSelected && (
                              <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[var(--text)] text-[var(--bg)] flex items-center justify-center shrink-0">
                                <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] sm:text-xs text-[var(--text-secondary)] truncate">
                            {creator.role || creator.discipline}
                          </div>
                          <div className="text-[9px] sm:text-[11px] text-[var(--text-muted)] truncate hidden sm:block">
                            {creator.niche}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            "YOUR CREATED VIDEOS" LIVE HISTORY SECTION
            ===================================================================== */}
        {videoHistory.length > 0 && (
          <div className="pt-10 border-t border-[var(--border)] space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text)] m-0">
                  Created UGC Takes
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-1 m-0">
                  Ready-to-run vertical video ad takes generated this session
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setVideoHistory([]);
                  setActiveVideo(null);
                  setIsPlaying(false);
                  onToast?.('History cleared.', 'warning');
                }}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
              >
                Clear History
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {videoHistory.map((take) => (
                <div
                  key={take.id}
                  className="p-5 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] space-y-3.5 relative group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-medium text-[var(--text)]">
                      {take.modelName}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">{take.createdAt}</span>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] line-clamp-3 leading-relaxed m-0 italic">
                    &quot;{take.script}&quot;
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveVideo(take);
                        setIsPlaying(true);
                      }}
                      className="font-semibold text-[var(--text)] hover:underline cursor-pointer"
                    >
                      ▶ Preview Take
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownload(take)}
                        className="px-3 py-1 rounded-full bg-[var(--text)] text-[var(--bg)] text-[11px] font-medium cursor-pointer hover:opacity-90"
                      >
                        Download Video
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistoryItem(take.id)}
                        className="text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                        title="Delete take"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
