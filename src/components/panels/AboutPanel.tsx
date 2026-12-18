import { useState } from 'react';
import { GraduationCap, MapPin, Sparkles, User } from 'lucide-react';
import { PORTFOLIO_PROFILE } from '../../data/portfolioData';

export default function AboutPanel() {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Portrait & Identity Summary */}
        <div className="lg:col-span-5 space-y-5">
          <div className="relative overflow-hidden rounded-xl border border-[#F4F1EA]/12 bg-[#0E1116] aspect-square max-w-[320px]">
            {!imgError ? (
              <img
                src={PORTFOLIO_PROFILE.portraitSrc}
                alt="Portrait of Akuri Venkata Surya Varun"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#0F131A] text-[#F4F1EA] p-6 text-center">
                <User className="w-12 h-12 text-[#2F5BEA] mb-3" />
                <span className="font-display text-2xl">{PORTFOLIO_PROFILE.monogram}</span>
                <span className="text-xs text-[#8B8F96] mt-1">{PORTFOLIO_PROFILE.fullName}</span>
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-[#F4F1EA]/10 pt-4">
            <div className="flex items-center gap-2 text-xs text-[#8B8F96]">
              <GraduationCap className="w-4 h-4 text-[#2F5BEA] shrink-0" />
              <span>{PORTFOLIO_PROFILE.academic.institution}</span>
              <span aria-hidden="true">·</span>
              <span>B.Tech CSE (2024 – 2028)</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#8B8F96]">
              <MapPin className="w-4 h-4 text-[#2F5BEA] shrink-0" />
              <span>Vaddeswaram, Andhra Pradesh</span>
            </div>
          </div>
        </div>

        {/* Right: Introduction, Philosophy & Development Interests */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-[#2F5BEA] font-semibold mb-2">
              Identity & Philosophy
            </p>
            <h3 className="font-display text-2xl sm:text-3xl text-[#F4F1EA] leading-snug text-balance">
              {PORTFOLIO_PROFILE.fullName}
            </h3>
            <p className="text-base text-[#F4F1EA]/90 mt-2 font-medium">
              {PORTFOLIO_PROFILE.headline}
            </p>
          </div>

          <div className="space-y-4 text-[15px] leading-relaxed text-[#F4F1EA]/85">
            {PORTFOLIO_PROFILE.aboutParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <blockquote className="p-5 rounded-xl bg-[#0D1016] border border-[#F4F1EA]/10">
            <p className="font-display text-lg sm:text-xl text-[#F4F1EA] leading-relaxed">
              &ldquo;{PORTFOLIO_PROFILE.philosophyQuote}&rdquo;
            </p>
          </blockquote>

          <div className="pt-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-[#8B8F96] mb-3">
              <Sparkles className="w-3.5 h-3.5 text-[#2F5BEA]" />
              <span>Development Interests</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#F4F1EA]/90">
              {PORTFOLIO_PROFILE.interests.map((item) => (
                <div
                  key={item}
                  className="px-3.5 py-2.5 rounded-lg bg-[#11141B] border border-[#F4F1EA]/8"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
