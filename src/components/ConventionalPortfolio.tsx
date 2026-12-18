import { useState } from 'react';
import { Compass, Menu, X } from 'lucide-react';
import { PORTFOLIO_PROFILE } from '../data/portfolioData';
import AboutPanel from './panels/AboutPanel';
import SkillsPanel from './panels/SkillsPanel';
import ExperiencePanel from './panels/ExperiencePanel';
import ProjectsPanel from './panels/ProjectsPanel';
import CredentialsPanel from './panels/CredentialsPanel';
import ContactPanel from './panels/ContactPanel';
import HobbiesLodgePanel from './panels/HobbiesLodgePanel';
import CaseStudyPavilionPanel from './panels/CaseStudyPavilionPanel';

interface ConventionalPortfolioProps {
  webglAvailable: boolean;
  onEnterWorld: () => void;
  onOpenCaseStudy?: (slug: string) => void;
  onOpenCaseStudyIndex?: () => void;
}

export default function ConventionalPortfolio({
  webglAvailable,
  onEnterWorld,
  onOpenCaseStudy,
  onOpenCaseStudyIndex,
}: ConventionalPortfolioProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#08090A] text-[#F4F1EA]">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#08090A]/95 border-b border-[#F4F1EA]/10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <a
            href="#top"
            className="font-display text-xl text-[#F4F1EA] whitespace-nowrap shrink-0"
          >
            {PORTFOLIO_PROFILE.monogram}
          </a>

          <nav
            aria-label="Portfolio sections"
            className="hidden md:flex items-center gap-5 text-sm text-[#8B8F96]"
          >
            <a href="#about" className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <a href="#skills" className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0">
              Skills
            </a>
            <a href="#experience" className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0">
              Experience
            </a>
            <a href="#projects" className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0">
              Projects
            </a>
            <a href="#hobbies" className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0">
              Hobbies
            </a>
            <a href="#case-studies" className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0">
              Case Studies
            </a>
            <a href="#credentials" className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0">
              Credentials
            </a>
            <a href="#contact" className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
          </nav>


          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#F4F1EA]/15 text-[#F4F1EA]"
            aria-label={mobileNavOpen ? 'Close portfolio navigation' : 'Open portfolio navigation'}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-portfolio-navigation"
            onClick={() => setMobileNavOpen((open) => !open)}
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div className="shrink-0">
            {webglAvailable ? (
              <button
                type="button"
                onClick={onEnterWorld}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-semibold text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Drive 3D World</span>
              </button>
            ) : (
              <a
                href="#contact"
                className="inline-flex items-center px-4 py-2 rounded-lg bg-[#2F5BEA] hover:bg-[#3A68F7] text-xs font-semibold text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0"
              >
                Get in Touch
              </a>
            )}
          </div>
        </div>
        {mobileNavOpen && (
          <nav
            id="mobile-portfolio-navigation"
            aria-label="Mobile portfolio sections"
            className="md:hidden border-t border-[#F4F1EA]/10 bg-[#08090A]"
          >
            <div className="max-w-6xl mx-auto px-6 py-3 grid grid-cols-2 gap-2 text-sm text-[#B8BBC2]">
              {[
                ['About', '#about'],
                ['Skills', '#skills'],
                ['Experience', '#experience'],
                ['Projects', '#projects'],
                ['Hobbies', '#hobbies'],
                ['Case Studies', '#case-studies'],
                ['Credentials', '#credentials'],
                ['Contact', '#contact'],
              ].map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg px-3 py-2.5 hover:bg-[#141821] hover:text-[#F4F1EA] focus-visible:outline-2 focus-visible:outline-[#2F5BEA]"
                >
                  {label}
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="top" className="max-w-6xl mx-auto px-6 py-12 sm:py-16 space-y-24">
        {/* Hero */}
        <section className="space-y-6 border-b border-[#F4F1EA]/10 pb-14">
          <p className="text-xs uppercase tracking-[0.2em] text-[#2F5BEA] font-semibold">
            Portfolio Overview
          </p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-[#F4F1EA] leading-[1.1] max-w-3xl text-balance">
            {PORTFOLIO_PROFILE.fullName}
          </h1>
          <p className="text-lg sm:text-xl text-[#F4F1EA]/85 max-w-2xl leading-relaxed">
            {PORTFOLIO_PROFILE.headline} {PORTFOLIO_PROFILE.introSummary}
          </p>
          {!webglAvailable && (
            <p className="text-xs text-[#8B8F96]">
              Viewing accessible portfolio mode (3D WebGL viewport unavailable in this browser session).
            </p>
          )}
        </section>

        <section id="about" className="scroll-mt-24 space-y-6">
          <h2 className="font-display text-3xl text-[#F4F1EA]">Identity & Philosophy</h2>
          <AboutPanel />
        </section>

        <section id="skills" className="scroll-mt-24 space-y-6">
          <h2 className="font-display text-3xl text-[#F4F1EA]">Engineering & Design Stack</h2>
          <SkillsPanel />
        </section>

        <section id="experience" className="scroll-mt-24 space-y-6">
          <h2 className="font-display text-3xl text-[#F4F1EA]">Industry Practice</h2>
          <ExperiencePanel />
        </section>

        <section id="projects" className="scroll-mt-24 space-y-6">
          <h2 className="font-display text-3xl text-[#F4F1EA]">Featured Projects</h2>
          <ProjectsPanel />
        </section>

        <section id="hobbies" className="scroll-mt-24 space-y-6">
          <h2 className="font-display text-3xl text-[#F4F1EA]">Hobbies & Creative World</h2>
          <HobbiesLodgePanel />
        </section>

        <section id="case-studies" className="scroll-mt-24 space-y-6">
          <h2 className="font-display text-3xl text-[#F4F1EA]">Case Study Archive</h2>
          <CaseStudyPavilionPanel
            onOpenCaseStudy={onOpenCaseStudy}
            onOpenCaseStudyIndex={onOpenCaseStudyIndex}
          />
        </section>

        <section id="credentials" className="scroll-mt-24 space-y-6">
          <h2 className="font-display text-3xl text-[#F4F1EA]">Academics & Credentials</h2>
          <CredentialsPanel />
        </section>

        <section id="contact" className="scroll-mt-24 pb-12 space-y-6">
          <h2 className="font-display text-3xl text-[#F4F1EA]">Contact</h2>
          <ContactPanel />
        </section>
      </main>

      <footer className="border-t border-[#F4F1EA]/10 py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8B8F96]">
          <p>© 2026 {PORTFOLIO_PROFILE.fullName}</p>
          <div className="flex items-center gap-5">
            <a
              href={PORTFOLIO_PROFILE.contact.github}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#F4F1EA] transition-colors"
            >
              GitHub
            </a>
            <a
              href={PORTFOLIO_PROFILE.contact.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#F4F1EA] transition-colors"
            >
              LinkedIn
            </a>
            <a
              href={`mailto:${PORTFOLIO_PROFILE.contact.email}`}
              className="hover:text-[#F4F1EA] transition-colors"
            >
              Email
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
