export type TabId = 'studio' | 'voices' | 'dialogue' | 'tags' | 'casting' | 'history';

export type InspectorTabId = 'delivery' | 'mastering';

export type TtsModelId = 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';

export type ExportBitrate = 128 | 192 | 320;

export interface VoiceProfile {
  id: string;
  ruName: string;
  gender: 'female' | 'male';
  register: string;
  character: string;
  description: string;
  tags: string[];
  warmth: number;
  brightness: number;
  depth: number;
  bars: number[];
  demoText: string;
}

export interface LanguageOption {
  code: string;
  label: string;
  sampleText: string;
}

export interface StyleOption {
  id: string;
  label: string;
  prompt: string;
}

export interface MasteringParams {
  lowGain: number;      // -12..12 dB at 140 Hz
  midGain: number;      // -12..12 dB at 1800 Hz
  highGain: number;     // -12..12 dB at 6500 Hz
  warmth: number;       // 0..100 %
  compression: number;  // 0..100 %
  room: number;         // 0..100 %
  speed: number;        // 0.65..1.65 x
  pitch: number;        // -6..6 semitones
  outputGain: number;   // -12..6 dB
}

export interface DeliverySettings {
  voice: string;
  model: TtsModelId;
  language: string;
  timbre: string;
  emotion: string;
  tempo: string;
  customStyle: string;
  styleIdea: string;
}

export interface BaseMasteringPreset {
  id: string;
  name: string;
  params: MasteringParams;
}

export interface CustomMasteringPreset {
  id: string;
  name: string;
  params: MasteringParams;
  includeDelivery: boolean;
  delivery?: {
    timbre: string;
    emotion: string;
    tempo: string;
  };
  createdAt: number;
}

export interface ScenarioTemplate {
  id: string;
  label: string;
  title: string;
  text: string;
  voice: string;
  timbre: string;
  emotion: string;
  tempo: string;
  model?: TtsModelId;
}

export interface DialogueSpeakerItem {
  id: string;
  speaker: string;
  voice: string;
  defaultStyle: string;
}

export interface DialogueLineItem {
  id: string;
  speakerId: string;
  text: string;
  style: string;
}

export type TagCategoryId = 'emotion' | 'breath' | 'backchannel' | 'style';

export interface TagItem {
  id: string;
  token: string;
  label: string;
  category: TagCategoryId;
  description: string;
  exampleText: string;
  stylePrompt?: string;
}

export interface HistoryEntry {
  id: string;
  kind: 'single' | 'dialogue';
  title: string;
  preview: string;
  speakerLabel: string;
  durationSec: number;
  sizeBytes: number;
  createdAt: number;
  mastering: MasteringParams;
  delivery?: DeliverySettings;
  dialogue?: {
    speakers: DialogueSpeakerItem[];
    lines: DialogueLineItem[];
  };
  provider?: 'google' | 'starimg';
  starSettings?: {model: 'elevenlabs-tts-v4-turbo' | 'elevenlabs-tts-v4'; voice: string; voices: Record<string,string>};
  singleText?: string;
  wavBlob: Blob;
}

export interface ActiveTrack {
  id: string;
  title: string;
  subtitle: string;
  wavBlob: Blob;
  durationSec: number;
  peaks: number[];
  kind: 'single' | 'dialogue' | 'preview';
}
