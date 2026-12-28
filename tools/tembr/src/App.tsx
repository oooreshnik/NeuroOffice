import { useCallback, useEffect, useState } from 'react';
import { StarStudio } from './components/StarStudio';
import { CastingView } from './components/CastingView';
import { WorkspaceField } from './components/WorkspaceField';
import { starVoice, starToWav, plainSpeech, type Provider, type StarModel } from './data/starimg';
import { DialogueView } from './components/DialogueView';
import { HistoryView } from './components/HistoryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StudioView } from './components/StudioView';
import { TagsView } from './components/TagsView';
import { TopBar } from './components/TopBar';
import { VoicesView } from './components/VoicesView';
import { WaveformDeck } from './components/WaveformDeck';
import {
  buildEffectiveStyle,
  DEFAULT_MASTERING,
  getVoiceById,
} from './data/catalog';
import { decodeWavBlob, extractWaveformPeaks } from './lib/audio';
import {
  addHistoryEntry,
  clearHistoryEntries,
  deleteHistoryEntry,
  listHistoryEntries,
  loadBitrate,
  loadCustomPresets,
  loadDelivery,
  loadMastering,
  loadStudioText,
  saveBitrate,
  saveCustomPresets,
  saveDelivery,
  saveMastering,
  saveStudioText,
} from './lib/storage';
import type {
  ActiveTrack,
  CustomMasteringPreset,
  DeliverySettings,
  DialogueLineItem,
  DialogueSpeakerItem,
  ExportBitrate,
  HistoryEntry,
  InspectorTabId,
  MasteringParams,
  ScenarioTemplate,
  TabId,
} from './types';

const INITIAL_SPEAKERS: DialogueSpeakerItem[] = [
  {
    id: 'sp-1',
    speaker: 'Анна',
    voice: 'Kore',
    defaultStyle: 'warm articulate podcast host, natural curiosity',
  },
  {
    id: 'sp-2',
    speaker: 'Максим',
    voice: 'Puck',
    defaultStyle: 'relaxed conversational co-host, thoughtful warmth',
  },
];

const INITIAL_LINES: DialogueLineItem[] = [
  {
    id: 'ln-1',
    speakerId: 'sp-1',
    text: 'Слушай, <breath> а ты замечал, как сильно меняется настроение текста, если просто замедлить темп?',
    style: '',
  },
  {
    id: 'ln-2',
    speakerId: 'sp-2',
    text: '|да|, точно! Стоит добавить короткую паузу перед главной мыслью — и фраза звучит совсем иначе.',
    style: 'mildly amused, warm agreement',
  },
  {
    id: 'ln-3',
    speakerId: 'sp-1',
    text: 'И ещё тёплый низ на эквалайзере <chuckle> — сразу ощущение позднего радиоэфира.',
    style: '',
  },
];

function makeTitleFromText(text: string, fallback: string): string {
  const cleaned = text.replace(/<[^>]+>|\|[^|]+\|/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback;
  const words = cleaned.split(' ').slice(0, 5).join(' ');
  return words.length > 42 ? `${words.slice(0, 42)}…` : words;
}

export default function App() {
  const [provider, setProvider] = useState<Provider>(()=>localStorage.getItem('tembr:provider')==='starimg'?'starimg':'google');
  const [providerHealth,setProviderHealth] = useState({google:false,starimg:false});
  const [starModel,setStarModel] = useState<StarModel>(()=>localStorage.getItem('tembr:star-model')==='elevenlabs-tts-v4'?'elevenlabs-tts-v4':'elevenlabs-tts-v4-turbo');
  const [starSingleVoice,setStarSingleVoice] = useState(()=>starVoice(localStorage.getItem('tembr:star-voice')??undefined));
  const [starSpeakerVoices,setStarSpeakerVoices] = useState<Record<string,string>>(()=>{try{return JSON.parse(localStorage.getItem('tembr:star-speakers')||'{}')||{};}catch{return {};}});
  const [starError,setStarError]=useState('');
  useEffect(()=>{fetch('/api/health').then(r=>r.json()).then(data=>{if(data.providers)setProviderHealth(data.providers);if(!localStorage.getItem('tembr:provider')&&data.defaultProvider==='starimg') setProvider('starimg');}).catch(()=>{});},[]);
  const selectProvider=(next:Provider)=>{setProvider(next);localStorage.setItem('tembr:provider',next);setStarError('');};
  useEffect(()=>{localStorage.setItem('tembr:star-model',starModel);localStorage.setItem('tembr:star-voice',starSingleVoice);localStorage.setItem('tembr:star-speakers',JSON.stringify(starSpeakerVoices));},[starModel,starSingleVoice,starSpeakerVoices]);
  const [activeTab, setActiveTab] = useState<TabId>('studio');
  const [inspectorTab, setInspectorTab] = useState<InspectorTabId>('delivery');

  const [studioText, setStudioText] = useState<string>(() => loadStudioText());
  const [delivery, setDelivery] = useState<DeliverySettings>(() => loadDelivery());
  const [mastering, setMastering] = useState<MasteringParams>(() => loadMastering());
  const [customPresets, setCustomPresets] = useState<CustomMasteringPreset[]>(() => loadCustomPresets());
  const [bitrate, setBitrate] = useState<ExportBitrate>(() => loadBitrate());

  const [dialogueSpeakers, setDialogueSpeakers] = useState<DialogueSpeakerItem[]>(INITIAL_SPEAKERS);
  const [dialogueLines, setDialogueLines] = useState<DialogueLineItem[]>(INITIAL_LINES);

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [activeTrack, setActiveTrack] = useState<ActiveTrack | null>(null);
  const [autoPlaySignal, setAutoPlaySignal] = useState(0);

  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [studioError, setStudioError] = useState('');
  const [dialogueError, setDialogueError] = useState('');

  const [isDesigningStyle, setIsDesigningStyle] = useState(false);
  const [styleSummary, setStyleSummary] = useState('');
  const [styleError, setStyleError] = useState('');

  useEffect(() => {
    saveStudioText(studioText);
  }, [studioText]);

  useEffect(() => {
    saveDelivery(delivery);
  }, [delivery]);

  useEffect(() => {
    saveMastering(mastering);
  }, [mastering]);

  useEffect(() => {
    saveCustomPresets(customPresets);
  }, [customPresets]);

  useEffect(() => {
    saveBitrate(bitrate);
  }, [bitrate]);

  useEffect(() => {
    void listHistoryEntries().then(setHistory);
  }, []);

  const handleUpdateDelivery = useCallback((patch: Partial<DeliverySettings>) => {
    setDelivery((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateMastering = useCallback((patch: Partial<MasteringParams>) => {
    setMastering((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetMastering = useCallback(() => {
    setMastering({ ...DEFAULT_MASTERING });
  }, []);

  const handleSavePreset = useCallback(
    (name: string, includeDelivery: boolean) => {
      const next: CustomMasteringPreset = {
        id: `preset-${Date.now()}`,
        name,
        params: { ...mastering },
        includeDelivery,
        ...(includeDelivery
          ? {
              delivery: {
                timbre: delivery.timbre,
                emotion: delivery.emotion,
                tempo: delivery.tempo,
              },
            }
          : {}),
        createdAt: Date.now(),
      };
      setCustomPresets((prev) => [next, ...prev]);
    },
    [mastering, delivery.timbre, delivery.emotion, delivery.tempo],
  );

  const handleApplyCustomPreset = useCallback((preset: CustomMasteringPreset) => {
    setMastering({ ...preset.params });
    if (preset.includeDelivery && preset.delivery) {
      setDelivery((prev) => ({
        ...prev,
        timbre: preset.delivery!.timbre,
        emotion: preset.delivery!.emotion,
        tempo: preset.delivery!.tempo,
      }));
    }
  }, []);

  const handleOverwritePreset = useCallback(
    (id: string) => {
      setCustomPresets((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                params: { ...mastering },
                ...(p.includeDelivery
                  ? {
                      delivery: {
                        timbre: delivery.timbre,
                        emotion: delivery.emotion,
                        tempo: delivery.tempo,
                      },
                    }
                  : {}),
              }
            : p,
        ),
      );
    },
    [mastering, delivery.timbre, delivery.emotion, delivery.tempo],
  );

  const handleRenamePreset = useCallback((id: string, name: string) => {
    setCustomPresets((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
  }, []);

  const handleDeletePreset = useCallback((id: string) => {
    setCustomPresets((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const handleApplyTemplate = useCallback((tpl: ScenarioTemplate) => {
    setStudioText(tpl.text);
    setDelivery((prev) => ({
      ...prev,
      voice: tpl.voice,
      timbre: tpl.timbre,
      emotion: tpl.emotion,
      tempo: tpl.tempo,
      ...(tpl.model ? { model: tpl.model } : {}),
    }));
    setStudioError('');
  }, []);

  const loadBlobIntoPlayer = useCallback(
    async (
      id: string,
      title: string,
      subtitle: string,
      wavBlob: Blob,
      kind: ActiveTrack['kind'],
      autoPlay: boolean,
    ) => {
      const decoded = await decodeWavBlob(wavBlob);
      const peaks = extractWaveformPeaks(decoded, 136);
      setActiveTrack({
        id,
        title,
        subtitle,
        wavBlob,
        durationSec: decoded.duration,
        peaks,
        kind,
      });
      if (autoPlay) {
        setAutoPlaySignal((n) => n + 1);
      }
      return decoded.duration;
    },
    [],
  );

  const handleSynthesizeSingle = useCallback(async () => {
    const trimmed = studioText.trim();
    if (!trimmed) {
      setStudioError('Введите текст для озвучивания.');
      setActiveTab('studio');
      return;
    }

    setStudioError('');
    setIsSynthesizing(true);

    try {
      const effectiveStyle = buildEffectiveStyle({
        timbre: delivery.timbre,
        emotion: delivery.emotion,
        tempo: delivery.tempo,
        customStyle: delivery.customStyle,
      });

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'single',
          model: delivery.model,
          voice: delivery.voice,
          language: delivery.language,
          text: trimmed,
          style: effectiveStyle,
        }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Не удалось выполнить синтез речи.');
      }

      const wavBlob = await res.blob();
      const voice = getVoiceById(delivery.voice);
      const id = `rec-${Date.now()}`;
      const title = makeTitleFromText(trimmed, `Запись ${voice.ruName}`);
      const durationSec = await loadBlobIntoPlayer(id, title, voice.ruName, wavBlob, 'single', true);

      const entry: HistoryEntry = {
        id,
        kind: 'single',
        title,
        preview: trimmed.replace(/\s+/g, ' ').slice(0, 140),
        speakerLabel: voice.ruName,
        durationSec,
        sizeBytes: wavBlob.size,
        createdAt: Date.now(),
        mastering: { ...mastering },
        delivery: { ...delivery },
        singleText: studioText,
        wavBlob,
      };
      const updated = await addHistoryEntry(entry);
      setHistory(updated);
    } catch (err) {
      setStudioError(err instanceof Error ? err.message : 'Ошибка при синтезе речи.');
      setActiveTab('studio');
    } finally {
      setIsSynthesizing(false);
    }
  }, [studioText, delivery, mastering, loadBlobIntoPlayer]);

  const handleSynthesizeDialogue = useCallback(async () => {
    const speakerMap = new Map(dialogueSpeakers.map((s) => [s.id, s]));
    const validLines = dialogueLines
      .map((l) => {
        const sp = speakerMap.get(l.speakerId);
        if (!sp || !l.text.trim()) return null;
        return {
          speaker: sp.speaker.trim() || 'Спикер',
          text: l.text.trim(),
          style: l.style.trim() || sp.defaultStyle.trim(),
        };
      })
      .filter((x): x is { speaker: string; text: string; style: string } => x !== null);

    if (validLines.length === 0) {
      setDialogueError('Добавьте хотя бы одну реплику с текстом.');
      return;
    }

    setDialogueError('');
    setIsSynthesizing(true);

    try {
      const speakersPayload = dialogueSpeakers
        .map((s) => ({
          speaker: s.speaker.trim() || 'Спикер',
          voice: s.voice,
        }));

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'dialogue',
          speakers: speakersPayload,
          lines: validLines,
        }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Не удалось озвучить диалог.');
      }

      const wavBlob = await res.blob();
      const id = `dlg-${Date.now()}`;
      const title = makeTitleFromText(validLines[0].text, 'Диалог');
      const durationSec = await loadBlobIntoPlayer(id, title, 'Диалог', wavBlob, 'dialogue', true);

      const entry: HistoryEntry = {
        id,
        kind: 'dialogue',
        title,
        preview: validLines.map((l) => `${l.speaker}: ${l.text}`).join(' ').slice(0, 160),
        speakerLabel: `Диалог · ${speakersPayload.length}`,
        durationSec,
        sizeBytes: wavBlob.size,
        createdAt: Date.now(),
        mastering: { ...mastering },
        dialogue: {
          speakers: dialogueSpeakers.map((s) => ({ ...s })),
          lines: dialogueLines.map((l) => ({ ...l })),
        },
        wavBlob,
      };
      const updated = await addHistoryEntry(entry);
      setHistory(updated);
    } catch (err) {
      setDialogueError(err instanceof Error ? err.message : 'Ошибка синтеза диалога.');
    } finally {
      setIsSynthesizing(false);
    }
  }, [dialogueSpeakers, dialogueLines, mastering, loadBlobIntoPlayer]);

  const handleStarSynthesize = async () => {
    if(isSynthesizing || !providerHealth.starimg)return;
    const kind=activeTab==='dialogue'?'dialogue':'single';
    const prepared=kind==='dialogue'?dialogueLines.flatMap(l=>{const idx=dialogueSpeakers.findIndex(s=>s.id===l.speakerId);const text=plainSpeech(l.text);return idx<0||!text?[]:[{text,voice:starVoice(starSpeakerVoices[l.speakerId],idx)}];}):[{text:plainSpeech(studioText),voice:starSingleVoice}];
    if(!prepared.length||prepared.some(l=>!l.text)){setStarError('Введите текст озвучки.');return;}
    setStarError('');setIsSynthesizing(true);
    try{
      const wavBlob=await starToWav(starModel,prepared);
      const id='star-'+Date.now();
      const title=makeTitleFromText(prepared[0].text,'ElevenLabs');
      const subtitle=kind==='dialogue'?'AI STAR · '+dialogueSpeakers.length+' голоса':'AI STAR · '+starSingleVoice;
      const durationSec=await loadBlobIntoPlayer(id,title,subtitle,wavBlob,kind,true);
      const entry:HistoryEntry={id,kind,title,preview:prepared.map(l=>l.text).join(' ').slice(0,160),speakerLabel:subtitle,durationSec,sizeBytes:wavBlob.size,createdAt:Date.now(),mastering:{...mastering},provider:'starimg',starSettings:{model:starModel,voice:starSingleVoice,voices:{...starSpeakerVoices}},wavBlob,...(kind==='dialogue'?{dialogue:{speakers:dialogueSpeakers.map(s=>({...s})),lines:dialogueLines.map(l=>({...l}))}}:{singleText:studioText})};
      setHistory(await addHistoryEntry(entry));
    }catch(e){setStarError(e instanceof Error?e.message:'Ошибка AI STAR');}finally{setIsSynthesizing(false);}
  };
  const handlePrimarySynthesize = () => {
    if(provider==='starimg'){void handleStarSynthesize();return;}
    if (activeTab === 'dialogue') {
      void handleSynthesizeDialogue();
    } else {
      void handleSynthesizeSingle();
    }
  };

  const handleGenerateStyle = useCallback(async () => {
    const idea = delivery.styleIdea.trim();
    if (!idea) return;

    setStyleError('');
    setStyleSummary('');
    setIsDesigningStyle(true);

    try {
      const voice = getVoiceById(delivery.voice);
      const res = await fetch('/api/tts/design-style', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: idea,
          voiceName: voice.id,
          language: delivery.language,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        style?: string;
        summaryRu?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Не удалось создать инструкцию подачи.');
      }

      setDelivery((prev) => ({
        ...prev,
        model: 'gemini-3.8-flash-tts',
        customStyle: data.style || '',
      }));
      setStyleSummary(data.summaryRu || '');
    } catch (err) {
      setStyleError(err instanceof Error ? err.message : 'Ошибка режиссуры голоса.');
    } finally {
      setIsDesigningStyle(false);
    }
  }, [delivery.styleIdea, delivery.voice, delivery.language]);

  const handleSelectVoiceFromCatalog = useCallback((voiceId: string) => {
    setDelivery((prev) => ({ ...prev, voice: voiceId }));
    setActiveTab('studio');
  }, []);

  const handleInsertTagFromLibrary = useCallback((token: string) => {
    setStudioText((prev) => {
      const trimmed = prev.trimEnd();
      const next = trimmed ? `${trimmed} ${token} ` : `${token} `;
      return next.slice(0, 8000);
    });
    setDelivery((prev) => ({ ...prev, model: 'gemini-3.8-flash-tts' }));
    setActiveTab('studio');
  }, []);

  const handleApplyStyleFromLibrary = useCallback((stylePrompt: string, label: string) => {
    setDelivery((prev) => ({
      ...prev,
      model: 'gemini-3.8-flash-tts',
      customStyle: stylePrompt,
      styleIdea: label,
    }));
    setStyleSummary(`Применён стиль: ${label}`);
    setInspectorTab('delivery');
    setActiveTab('studio');
  }, []);

  const handlePlayHistoryEntry = useCallback(
    async (entry: HistoryEntry) => {
      setMastering({ ...entry.mastering });
      await loadBlobIntoPlayer(
        entry.id,
        entry.title,
        entry.speakerLabel,
        entry.wavBlob,
        entry.kind,
        true,
      );
    },
    [loadBlobIntoPlayer],
  );

  const handleRestoreHistoryEntry = useCallback((entry: HistoryEntry) => {
    setMastering({ ...entry.mastering });
    const nextProvider=entry.provider==='starimg'?'starimg':'google';
    setProvider(nextProvider);localStorage.setItem('tembr:provider',nextProvider);
    if(entry.starSettings){setStarModel(entry.starSettings.model);setStarSingleVoice(starVoice(entry.starSettings.voice));setStarSpeakerVoices(entry.starSettings.voices);}
    if (entry.kind === 'dialogue' && entry.dialogue) {
      setDialogueSpeakers(entry.dialogue.speakers);
      setDialogueLines(entry.dialogue.lines);
      setActiveTab('dialogue');
      return;
    }
    if (entry.delivery) {
      setDelivery({ ...entry.delivery });
    }
    if (entry.singleText !== undefined) {
      setStudioText(entry.singleText);
    }
    setActiveTab('studio');
  }, []);

  const handleDeleteHistoryEntry = useCallback(async (id: string) => {
    const updated = await deleteHistoryEntry(id);
    setHistory(updated);
    setActiveTrack((prev) => (prev?.id === id ? null : prev));
  }, []);

  const handleClearHistory = useCallback(async () => {
    await clearHistoryEntries();
    setHistory([]);
    setActiveTrack(null);
  }, []);

  const canSynthesize =
    activeTab === 'dialogue'
      ? dialogueLines.some((l) => l.text.trim().length > 0)
      : studioText.trim().length > 0;

  return (
    <div className="flex h-full min-h-screen flex-col overflow-hidden bg-[#050505] text-white">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isSynthesizing={isSynthesizing}
        onSynthesize={handlePrimarySynthesize}
        canSynthesize={canSynthesize && (activeTab==='studio'||activeTab==='dialogue') && (provider==='google'||providerHealth.starimg)}
      />

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 bg-[#0b0b0b] px-4 py-2 md:px-6">
        <span className="mr-2 font-mono text-[10px] tracking-widest text-zinc-500">ДВИЖОК</span>
        {(['google','starimg'] as const).map(p=><button key={p} type="button" aria-pressed={provider===p} disabled={isSynthesizing} onClick={()=>selectProvider(p)} className={'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 '+(provider===p?'border-white bg-white text-black':'border-white/10 text-zinc-400 hover:text-white')}>{p==='google'?'Google Gemini':'ElevenLabs / AI STAR'} <span className={'ml-1 inline-block h-1.5 w-1.5 rounded-full '+(providerHealth[p]?'bg-emerald-500':'bg-zinc-500')}/></button>)}
      </div>
      <OfflineIndicator />

      <main className="tembr-field-main flex min-h-0 flex-1 flex-col overflow-hidden">
        <WorkspaceField />
        {activeTab === 'casting' && <CastingView />}
        {provider === 'starimg' && activeTab !== 'history' && activeTab !== 'casting' && <StarStudio tab={activeTab} text={studioText} setText={setStudioText} voice={starSingleVoice} setVoice={setStarSingleVoice} model={starModel} setModel={setStarModel} voices={starSpeakerVoices} setVoices={setStarSpeakerVoices} speakers={dialogueSpeakers} setSpeakers={setDialogueSpeakers} lines={dialogueLines} setLines={setDialogueLines} mastering={mastering} setMastering={handleUpdateMastering} onSynth={()=>void handleStarSynthesize()} busy={isSynthesizing} configured={providerHealth.starimg} error={starError} onStudio={()=>setActiveTab('studio')} onGoogle={()=>selectProvider('google')}/>}
        {provider === 'google' && activeTab === 'studio' && (
          <StudioView
            text={studioText}
            onChangeText={setStudioText}
            delivery={delivery}
            onChangeDelivery={handleUpdateDelivery}
            mastering={mastering}
            onChangeMastering={handleUpdateMastering}
            onResetMastering={handleResetMastering}
            customPresets={customPresets}
            onSavePreset={handleSavePreset}
            onApplyCustomPreset={handleApplyCustomPreset}
            onOverwritePreset={handleOverwritePreset}
            onRenamePreset={handleRenamePreset}
            onDeletePreset={handleDeletePreset}
            onApplyTemplate={handleApplyTemplate}
            onOpenCatalog={() => setActiveTab('voices')}
            onOpenTags={() => setActiveTab('tags')}
            onSynthesize={handlePrimarySynthesize}
            onGenerateStyle={handleGenerateStyle}
            isDesigningStyle={isDesigningStyle}
            styleSummary={styleSummary}
            styleError={styleError}
            error={studioError}
            onDismissError={() => setStudioError('')}
            inspectorTab={inspectorTab}
            onChangeInspectorTab={setInspectorTab}
          />
        )}

        {provider === 'google' && activeTab === 'voices' && (
          <VoicesView
            selectedVoiceId={delivery.voice}
            onSelectVoice={handleSelectVoiceFromCatalog}
            language={delivery.language}
          />
        )}

        {provider === 'google' && activeTab === 'dialogue' && (
          <DialogueView
            speakers={dialogueSpeakers}
            lines={dialogueLines}
            onChangeSpeakers={setDialogueSpeakers}
            onChangeLines={setDialogueLines}
            onSynthesizeDialogue={() => void handleSynthesizeDialogue()}
            isSynthesizing={isSynthesizing}
            error={dialogueError}
            onDismissError={() => setDialogueError('')}
          />
        )}

        {provider === 'google' && activeTab === 'tags' && (
          <TagsView
            activeVoiceId={delivery.voice}
            onInsertTag={handleInsertTagFromLibrary}
            onApplyStyle={handleApplyStyleFromLibrary}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            entries={history}
            activeTrackId={activeTrack?.id ?? null}
            onPlayEntry={(entry) => void handlePlayHistoryEntry(entry)}
            onRestoreToStudio={handleRestoreHistoryEntry}
            onDeleteEntry={(id) => void handleDeleteHistoryEntry(id)}
            onClearAll={() => void handleClearHistory()}
            onGoToStudio={() => setActiveTab('studio')}
          />
        )}
      </main>

      <div className={activeTab === 'casting' ? 'hidden' : 'contents'}>
      <WaveformDeck
        track={activeTrack}
        mastering={mastering}
        bitrate={bitrate}
        onChangeBitrate={setBitrate}
        autoPlaySignal={autoPlaySignal}
        suspended={activeTab === 'casting'}
      />
      </div>
    </div>
  );
}
