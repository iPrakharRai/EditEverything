import React from 'react';
import { ShieldCheck, CheckCircle2, ArrowRight, HelpCircle } from 'lucide-react';
import { getToolGuide } from '../data/toolGuides';
import { TOOL_SEO_MAP } from '../data/seoData';
import { handleSpaNavigation } from '../utils/spaLink';

interface ToolSeoDetailsProps {
  toolId: string;
  onSelectTool: (toolId: string) => void;
}

export const ToolSeoDetails: React.FC<ToolSeoDetailsProps> = ({ toolId, onSelectTool }) => {
  if (toolId === 'about' || toolId === 'privacy-security') {
    return null;
  }

  const guide = getToolGuide(toolId);
  const seoMeta = TOOL_SEO_MAP[toolId];

  return (
    <section
      aria-label="Tool Guide and Technical Specifications"
      className="max-w-5xl mx-auto px-4 pb-14 pt-4 space-y-6"
    >
      <div className="bg-white/95 rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-800">
              {seoMeta ? `About ${seoMeta.title.split('|')[0].trim()}` : 'How This Browser Tool Works'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed max-w-3xl">
              {guide.summary}
            </p>
          </div>
          <a
            href="/privacy-security"
            onClick={(e) => handleSpaNavigation(e, () => onSelectTool('privacy-security'))}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold shrink-0 transition"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Zero-Upload Proof</span>
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Step-by-Step Workflow
            </h3>
            <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700">
              {guide.howTo.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-cyan-100 text-cyan-800 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Common Use Cases
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
              {guide.useCases.map((uc, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{uc}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {guide.demoImage && (
          <figure className="pt-5 border-t border-slate-100">
            <img
              src={guide.demoImage.src}
              alt={guide.demoImage.alt}
              width={guide.demoImage.width}
              height={guide.demoImage.height}
              loading="lazy"
              className="w-full h-auto rounded-2xl border border-slate-200 shadow-xs bg-slate-50"
            />
            <figcaption className="text-xs text-slate-500 mt-2 text-center">
              {guide.demoImage.caption}
            </figcaption>
          </figure>
        )}

        {guide.specTable && (
          <div className="pt-5 border-t border-slate-100 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {guide.specTable.title}
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    {guide.specTable.headers.map((header) => (
                      <th key={header} className="px-3.5 py-2.5 whitespace-nowrap">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {guide.specTable.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/70">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-3.5 py-2.5 ${cIdx === 0 ? 'font-semibold text-slate-800' : ''}`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {guide.specTable.caption && (
              <p className="text-[11px] text-slate-500">{guide.specTable.caption}</p>
            )}
          </div>
        )}

        <div className="pt-5 border-t border-slate-100">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-cyan-600" />
            <span>Frequently Asked Questions</span>
          </h3>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {guide.faqs.map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <dt className="font-bold text-xs sm:text-sm text-slate-800 mb-1">{item.q}</dt>
                <dd className="text-xs text-slate-600 leading-relaxed">{item.a}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Related Workflows:
          </span>
          <div className="flex flex-wrap gap-2">
            {guide.related.map((rel) => (
              <a
                key={rel.id}
                href={`/${rel.id}`}
                onClick={(e) => handleSpaNavigation(e, () => onSelectTool(rel.id))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-cyan-50 text-slate-700 hover:text-cyan-800 text-xs font-semibold transition"
              >
                <span>{rel.label}</span>
                <ArrowRight className="w-3 h-3" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
