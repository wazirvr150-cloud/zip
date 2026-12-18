export interface CaseStudyEntry {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  date?: string;
  summary: string;
  /** Root-relative path to the standalone static HTML file inside public/case-studies/<slug>/index.html */
  htmlPath: string;
  tags: string[];
}

/**
 * Case Study Archive Registry.
 * Add entries here once standalone HTML case study folders are placed under /public/case-studies/<slug>/.
 * Example:
 * {
 *   slug: 'design-system-audit',
 *   title: 'Design System Case Study',
 *   subtitle: 'Architecture & Visual Language',
 *   category: 'UI/UX Case Study',
 *   date: '2026',
 *   summary: 'Standalone HTML exhibition preserving original layout, stylesheets, scripts, and assets.',
 *   htmlPath: '/case-studies/design-system-audit/index.html',
 *   tags: ['Design System', 'Accessibility'],
 * }
 */
export const CASE_STUDIES: CaseStudyEntry[] = [];

export function findCaseStudyBySlug(slug: string): CaseStudyEntry | undefined {
  return CASE_STUDIES.find((entry) => entry.slug === slug);
}
