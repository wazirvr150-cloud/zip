import { useState } from 'react';
import { BookOpen, DoorOpen, ExternalLink, Headphones, Music, PenTool, Play } from 'lucide-react';
import {
  MUSIC_CORNER_DATA,
  parseYouTubeUrl,
  STORY_WRITING_CORNER_DATA,
} from '../../data/hobbiesData';

export type HobbyCorner = 'writings' | 'music' | 'story-writing';

interface HobbiesLodgePanelProps {
  initialCorner?: HobbyCorner;
  onWalkInside?: () => void;
}

export default function HobbiesLodgePanel({
  initialCorner = 'writings',
  onWalkInside,
}: HobbiesLodgePanelProps) {
  const [corner, setCorner] = useState<HobbyCorner>(initialCorner);
  const [selectedVideoId, setSelectedVideoId] = useState<string>(
    MUSIC_CORNER_DATA.featuredTracks[0]?.videoId || ''
  );

  const yt = parseYouTubeUrl(MUSIC_CORNER_DATA.youtubeUrl);
  const activeTrack =
    MUSIC_CORNER_DATA.featuredTracks.find((t) => t.videoId === selectedVideoId) ||
    MUSIC_CORNER_DATA.featuredTracks[0];
  const embedSrc = yt.kind === 'video' && yt.embedUrl ? yt.embedUrl : activeTrack?.embedUrl || null;
  const openChannelUrl = yt.watchUrl || MUSIC_CORNER_DATA.youtubeUrl;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-[#8B8F96]">
          A peaceful lakeside retreat overlooking the frozen water—dedicated to creative storytelling, music exploration, and quiet writing.
        </p>
        {onWalkInside && (
          <button
            type="button"
            onClick={onWalkInside}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-medium text-[#F4F1EA] transition-colors shrink-0"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>Walk Inside 3D Lodge</span>
          </button>
        )}
      </div>

      {/* Three Lodge Experiences */}
      <div
        role="tablist"
        aria-label="Hobbies Lodge Experiences"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
      >
        {[
          {
            id: 'writings' as HobbyCorner,
            label: 'Experience A',
            title: 'Writings of WazirV',
            icon: <BookOpen className="w-4 h-4" />,
          },
          {
            id: 'music' as HobbyCorner,
            label: 'Experience B',
            title: 'Music Creation',
            icon: <Music className="w-4 h-4" />,
          },
          {
            id: 'story-writing' as HobbyCorner,
            label: 'Experience C',
            title: 'Story Writing',
            icon: <PenTool className="w-4 h-4" />,
          },
        ].map((tab) => {
          const active = corner === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCorner(tab.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left border transition-colors ${
                active
                  ? 'bg-[#2F5BEA]/18 border-[#2F5BEA] text-[#F4F1EA]'
                  : 'bg-[#0D1016] border-[#F4F1EA]/10 text-[#8B8F96] hover:text-[#F4F1EA] hover:border-[#F4F1EA]/25'
              }`}
            >
              <span className={active ? 'text-[#2F5BEA]' : 'text-[#8B8F96]'}>{tab.icon}</span>
              <div className="min-w-0">
                <span className="block text-[11px] uppercase tracking-wider text-[#8B8F96]">
                  {tab.label}
                </span>
                <span className="block font-display text-base truncate">{tab.title}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* A. WRITINGS OF WAZIRV — Storytelling Pavilion */}
      {corner === 'writings' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#F4F1EA]/15 bg-[#090B10] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#F4F1EA]/10 pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#2F5BEA] font-semibold">
                  Personal Storytelling Sanctuary · The Story Vault
                </p>
                <h3 className="font-display text-2xl sm:text-3xl text-[#F4F1EA] mt-1">
                  {STORY_WRITING_CORNER_DATA.featuredPlatformName}
                </h3>
                <p className="text-sm text-[#8B8F96] mt-1 italic">
                  “{STORY_WRITING_CORNER_DATA.philosophy}”
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href={STORY_WRITING_CORNER_DATA.featuredPlatformUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-medium transition-colors"
                >
                  <span>Visit Writings of WazirV</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <a
                  href={STORY_WRITING_CORNER_DATA.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141821] hover:bg-[#1C222E] border border-[#F4F1EA]/15 text-[#F4F1EA] text-sm font-medium transition-colors"
                >
                  <span>@writings_of_wazirv</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {STORY_WRITING_CORNER_DATA.archiveMetrics.map((m) => (
                <div
                  key={m.label}
                  className="p-3.5 rounded-lg bg-[#0D1016] border border-[#F4F1EA]/10"
                >
                  <span className="block text-[11px] uppercase tracking-wider text-[#8B8F96]">
                    {m.label}
                  </span>
                  <span className="block text-sm font-semibold text-[#F4F1EA] mt-1">
                    {m.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#8B8F96]">
                Curated Story Collection Previews
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {STORY_WRITING_CORNER_DATA.manuscripts.map((story) => (
                  <article
                    key={story.title}
                    className="p-4 rounded-xl bg-[#0D1119] border border-[#F4F1EA]/10 space-y-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h4 className="font-display text-lg text-[#F4F1EA]">{story.title}</h4>
                      <span className="text-[11px] text-[#2F5BEA] shrink-0">{story.mood}</span>
                    </div>
                    <p className="text-xs text-[#F4F1EA]/70">{story.subtitle}</p>
                    <p className="text-xs text-[#8B8F96] leading-relaxed">{story.note}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* B. MUSIC CREATION — EchoCrafted Music Studio Corner */}
      {corner === 'music' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#F4F1EA]/15 bg-[#090B10] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#F4F1EA]/10 pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#2F5BEA] font-semibold">
                  {MUSIC_CORNER_DATA.studioSubtitle} · {MUSIC_CORNER_DATA.channelHandle}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl text-[#F4F1EA] mt-1">
                  {MUSIC_CORNER_DATA.channelName}
                </h3>
              </div>
              {yt.configured && (
                <a
                  href={openChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-sm font-medium transition-colors shrink-0"
                >
                  <span>Open on YouTube</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>

            <p className="text-sm text-[#F4F1EA]/85 leading-relaxed">
              {MUSIC_CORNER_DATA.description}
            </p>

            <p className="text-xs text-[#8B8F96] rounded-lg border border-[#F4F1EA]/10 bg-[#0D1016] px-3 py-2">
              Track list is a hand-curated selection. New channel uploads are not synced automatically yet; this selection is updated in the portfolio data.
            </p>

            {/* Official Privacy-Enhanced YouTube Player (No Autoplay) */}
            {yt.configured && embedSrc ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 space-y-3">
                  {activeTrack && (
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-[#F4F1EA] leading-snug">
                        {activeTrack.title}
                      </p>
                      <a
                        href={activeTrack.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#2F5BEA] hover:underline shrink-0 whitespace-nowrap"
                      >
                        Watch Video ↗
                      </a>
                    </div>
                  )}
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#F4F1EA]/15 bg-[#050608]">
                    <iframe
                      key={embedSrc}
                      src={embedSrc}
                      title={activeTrack?.title || MUSIC_CORNER_DATA.channelName}
                      className="w-full h-full border-0"
                      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>

                {/* Curated Channel Track Selector */}
                <div className="lg:col-span-5 space-y-2.5">
                  <p className="text-xs uppercase tracking-[0.14em] text-[#8B8F96]">
                    Studio Tracks · {MUSIC_CORNER_DATA.channelHandle}
                  </p>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {MUSIC_CORNER_DATA.featuredTracks.map((track) => {
                      const isPlaying = activeTrack?.videoId === track.videoId;
                      return (
                        <button
                          key={track.videoId}
                          type="button"
                          onClick={() => setSelectedVideoId(track.videoId)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors flex items-start gap-2.5 ${
                            isPlaying
                              ? 'bg-[#2F5BEA]/18 border-[#2F5BEA] text-[#F4F1EA]'
                              : 'bg-[#0D1016] border-[#F4F1EA]/10 text-[#8B8F96] hover:text-[#F4F1EA] hover:border-[#F4F1EA]/25'
                          }`}
                        >
                          <Play
                            className={`w-3.5 h-3.5 mt-1 shrink-0 ${
                              isPlaying ? 'text-[#2F5BEA]' : 'text-[#8B8F96]'
                            }`}
                          />
                          <span className="text-xs leading-relaxed line-clamp-2">
                            {track.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[#F4F1EA]/12 bg-[#0D1016] p-6 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#2F5BEA]/15 border border-[#2F5BEA]/40 flex items-center justify-center text-[#2F5BEA] shrink-0">
                    <Headphones className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-display text-lg text-[#F4F1EA]">
                      Studio Video Showcase Ready
                    </h4>
                    <p className="text-sm text-[#8B8F96] leading-relaxed">
                      No YouTube track link has been attached yet. Once a real YouTube URL is set in{' '}
                      <code className="font-mono-num text-xs text-[#F4F1EA]/85 bg-[#151923] px-1.5 py-0.5 rounded">
                        YOUTUBE_MUSIC_URL
                      </code>
                      , this studio corner displays the privacy-enhanced YouTube player without autoplay and links straight to YouTube.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-[#F4F1EA]/8 flex flex-wrap gap-2">
              {MUSIC_CORNER_DATA.equipment.map((item) => (
                <span
                  key={item}
                  className="text-xs px-3 py-1.5 rounded-lg bg-[#131720] border border-[#F4F1EA]/10 text-[#F4F1EA]/80"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* C. STORY WRITING — Minimal Reading & Writing Desk */}
      {corner === 'story-writing' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#F4F1EA]/15 bg-[#090B10] p-5 sm:p-6 space-y-5">
            <div className="border-b border-[#F4F1EA]/10 pb-4">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#2F5BEA] font-semibold">
                {STORY_WRITING_CORNER_DATA.subtitle}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl text-[#F4F1EA] mt-1">
                {STORY_WRITING_CORNER_DATA.sectionTitle}
              </h3>
            </div>

            <p className="text-[15px] text-[#F4F1EA]/88 leading-relaxed">
              {STORY_WRITING_CORNER_DATA.introduction}
            </p>

            <blockquote className="p-4 rounded-xl bg-[#0D1016] border-l-2 border-[#2F5BEA] font-display text-lg text-[#F4F1EA]">
              “{STORY_WRITING_CORNER_DATA.philosophy}”
            </blockquote>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#F4F1EA]/10">
              <p className="text-xs text-[#8B8F96]">
                Full manuscripts and mood collections live inside the Writings of WazirV archive.
              </p>
              <a
                href={STORY_WRITING_CORNER_DATA.featuredPlatformUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-[#F4F1EA] text-xs font-medium transition-colors"
              >
                <span>Open Story Archive</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
