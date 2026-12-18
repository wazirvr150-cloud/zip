export const YOUTUBE_MUSIC_URL = 'https://www.youtube.com/@EchoCrafted_Music';

export interface ParsedYouTubeConfig {
  configured: boolean;
  kind: 'video' | 'channel' | 'unconfigured';
  videoId: string | null;
  channelHandle: string | null;
  embedUrl: string | null;
  watchUrl: string | null;
  rawUrl: string;
}

export function parseYouTubeUrl(url: string): ParsedYouTubeConfig {
  const trimmed = (url || '').trim();
  if (!trimmed || trimmed === '[INSERT MY YOUTUBE URL HERE]' || trimmed.includes('INSERT MY YOUTUBE')) {
    return {
      configured: false,
      kind: 'unconfigured',
      videoId: null,
      channelHandle: null,
      embedUrl: null,
      watchUrl: null,
      rawUrl: trimmed,
    };
  }

  let videoId: string | null = null;
  let channelHandle: string | null = null;
  let channelId: string | null = null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const candidate = parsed.pathname.split('/').filter(Boolean)[0];
      if (candidate && /^[a-zA-Z0-9_-]{6,20}$/.test(candidate)) {
        videoId = candidate;
      }
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
          videoId = v;
        }
      } else if (
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/shorts/') ||
        parsed.pathname.startsWith('/live/')
      ) {
        const candidate = parsed.pathname.split('/').filter(Boolean)[1];
        if (candidate && /^[a-zA-Z0-9_-]{6,20}$/.test(candidate)) {
          videoId = candidate;
        }
      } else if (parsed.pathname.startsWith('/@')) {
        channelHandle = parsed.pathname.slice(1).split('/')[0];
      } else if (parsed.pathname.startsWith('/channel/')) {
        channelId = parsed.pathname.split('/').filter(Boolean)[1] || null;
      }
    }
  } catch {
    return {
      configured: false,
      kind: 'unconfigured',
      videoId: null,
      channelHandle: null,
      embedUrl: null,
      watchUrl: null,
      rawUrl: trimmed,
    };
  }

  if (videoId) {
    return {
      configured: true,
      kind: 'video',
      videoId,
      channelHandle: null,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&autoplay=0`,
      watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
      rawUrl: trimmed,
    };
  }

  if (channelHandle || channelId) {
    return {
      configured: true,
      kind: 'channel',
      videoId: null,
      channelHandle,
      embedUrl: channelId
        ? `https://www.youtube-nocookie.com/embed/videoseries?list=${channelId.replace(/^UC/, 'UU')}&rel=0&autoplay=0`
        : null,
      watchUrl: trimmed,
      rawUrl: trimmed,
    };
  }

  return {
    configured: false,
    kind: 'unconfigured',
    videoId: null,
    channelHandle: null,
    embedUrl: null,
    watchUrl: null,
    rawUrl: trimmed,
  };
}

export interface YouTubeTrack {
  videoId: string;
  title: string;
  watchUrl: string;
  embedUrl: string;
}

export interface MusicCornerConfig {
  sectionTitle: string;
  studioSubtitle: string;
  channelName: string;
  channelHandle: string;
  description: string;
  youtubeUrl: string;
  featuredTracks: YouTubeTrack[];
  equipment: string[];
}

export const MUSIC_CORNER_DATA: MusicCornerConfig = {
  sectionTitle: 'Music Creation',
  studioSubtitle: 'Lakeside Recording & Production Room',
  channelName: 'EchoCrafted Music',
  channelHandle: '@EchoCrafted_Music',
  description:
    'Alongside frontend engineering and visual design, composing devotional, mythological, and ambient orchestral tracks on EchoCrafted Music is an essential creative outlet inside the Hobbies Lodge.',
  youtubeUrl: YOUTUBE_MUSIC_URL,
  featuredTracks: [
    {
      videoId: '_7QPCd4otH0',
      title: "Peace of Ayodhya: Lord Rama's Eternal Reign | Meditation Music with Sitar & Flute | Ram Rajya Vibes",
      watchUrl: 'https://www.youtube.com/watch?v=_7QPCd4otH0',
      embedUrl: 'https://www.youtube-nocookie.com/embed/_7QPCd4otH0?rel=0&autoplay=0',
    },
    {
      videoId: '0mvsRDKoW_8',
      title: 'Shiva Tandava: Cosmic Destruction Dance | Epic Lord Shiva Music | Damaru Beats | EchoCrafted',
      watchUrl: 'https://www.youtube.com/watch?v=0mvsRDKoW_8',
      embedUrl: 'https://www.youtube-nocookie.com/embed/0mvsRDKoW_8?rel=0&autoplay=0',
    },
    {
      videoId: 'ayc5mF-oJ9A',
      title: 'Awakening the Nine Goddesses | Navadurga Stotram | Divine Vedic Chants | Epic Devotional Music',
      watchUrl: 'https://www.youtube.com/watch?v=ayc5mF-oJ9A',
      embedUrl: 'https://www.youtube-nocookie.com/embed/ayc5mF-oJ9A?rel=0&autoplay=0',
    },
    {
      videoId: 'oauTRA0ojvQ',
      title: "Garuda Unleashed | Epic Divine Flight | Lord Vishnu's Eagle | Cinematic Mridangam Music",
      watchUrl: 'https://www.youtube.com/watch?v=oauTRA0ojvQ',
      embedUrl: 'https://www.youtube-nocookie.com/embed/oauTRA0ojvQ?rel=0&autoplay=0',
    },
    {
      videoId: 'G5m0sxBfe8s',
      title: "Ganga's Divine Descent | Celestial River Falls to Earth | Ethereal Orchestral Devotional Music",
      watchUrl: 'https://www.youtube.com/watch?v=G5m0sxBfe8s',
      embedUrl: 'https://www.youtube-nocookie.com/embed/G5m0sxBfe8s?rel=0&autoplay=0',
    },
    {
      videoId: 'ltfiLNKyjC8',
      title: 'The Flute of Krishna | Divine Love & Transcendence | Ethereal Orchestral Devotional | EchoCrafted',
      watchUrl: 'https://www.youtube.com/watch?v=ltfiLNKyjC8',
      embedUrl: 'https://www.youtube-nocookie.com/embed/ltfiLNKyjC8?rel=0&autoplay=0',
    },
  ],
  equipment: [
    'Production Desk & Audio Workstation',
    'Nearfield Studio Monitors',
    'MIDI Keyboard Controller',
    'Studio Reference Headphones',
    'Acoustic Wall Treatment',
  ],
};

export interface StoryWritingCornerData {
  sectionTitle: string;
  subtitle: string;
  introduction: string;
  philosophy: string;
  featuredPlatformName: string;
  featuredPlatformUrl: string;
  instagramUrl: string;
  archiveMetrics: { label: string; value: string }[];
  manuscripts: { title: string; subtitle: string; mood: string; note: string }[];
}

export const STORY_WRITING_CORNER_DATA: StoryWritingCornerData = {
  sectionTitle: 'Story Writing Corner',
  subtitle: 'Quiet Mountain Desk & Personal Manuscripts',
  introduction:
    'Writing original fiction is where I step away from frameworks and focus purely on atmosphere, emotional pacing, and character silence. Stories begin as handwritten notes before becoming dedicated reading experiences.',
  philosophy: 'Every Story Leaves a Trace.',
  featuredPlatformName: 'Writings of WazirV',
  featuredPlatformUrl: 'https://writings-of-wazirv.onrender.com/',
  instagramUrl: 'https://www.instagram.com/writings_of_wazirv/',
  archiveMetrics: [
    { label: 'Published Vault', value: '13 Original Stories' },
    { label: 'Written Volume', value: '~85,200 Words' },
    { label: 'Mood Genres', value: '9 Curated Collections' },
    { label: 'Reading Time', value: '~7 Hours Total' },
  ],
  manuscripts: [
    {
      title: 'Abhinayam',
      subtitle: 'Act I · The Echo Of A Previous Life',
      mood: 'Devotion & sadness · ~45 min',
      note: 'Written over three months; page colors shift smoothly on scroll to mirror the emotional arc of the narrative.',
    },
    {
      title: 'Kali — The Five Paths',
      subtitle: 'Mythological · Destiny & Hard Choices',
      mood: 'Heavy & intense',
      note: 'Rewritten across multiple drafts exploring heroes, destiny, and moral turning points.',
    },
    {
      title: 'Kadha Laga Modhalaina Oka Parichayam',
      subtitle: 'Written in Telugu first',
      mood: 'Warm & nostalgic',
      note: 'A quiet love story drafted originally in Telugu to preserve its natural warmth and cadence.',
    },
    {
      title: 'Unsaid — Silence in Love',
      subtitle: 'Personal Favorite',
      mood: 'Quiet & sad',
      note: 'An intimate character study of two people who never spoke what they felt.',
    },
  ],
};
