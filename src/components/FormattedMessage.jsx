import React from 'react';
import ChemicalDiagram from './ChemicalDiagram.jsx';

// Formats Markdown, lists, bullet points, chemical diagrams, and formulas
export default function FormattedMessage({ text }) {
  if (!text) return null;

  // Split lines to format blocks
  const lines = text.split('\n');

  return (
    <div className="min-w-0 space-y-1.5 text-xs sm:text-sm leading-relaxed [overflow-wrap:anywhere]">
      {lines.map((line, index) => {
        const trimmed = line.trim();

        // Empty line
        if (!trimmed) {
          return <div key={index} className="h-1.5" />;
        }

        // Chemical Diagram tag e.g. [chem:wedge-dash] or [chem:fischer-lactic]
        const chemMatch = trimmed.match(/^\[chem:([a-z0-9\-]+)\]$/i);
        if (chemMatch) {
          return <ChemicalDiagram key={index} type={chemMatch[1].toLowerCase()} />;
        }

        // Section header (### or ##)
        if (trimmed.startsWith('### ') || trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
          const headerText = trimmed.replace(/^#+\s*/, '');
          return (
            <h4 key={index} className="font-black text-pink-700 text-sm sm:text-base mt-2 mb-1 border-b border-pink-100 pb-0.5">
              {formatInline(headerText)}
            </h4>
          );
        }

        // Bullet point
        if (trimmed.startsWith('• ') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const bulletText = trimmed.replace(/^[•\-\*]\s*/, '');
          return (
            <div key={index} className="flex items-start gap-2 mr-1">
              <span className="text-pink-500 font-bold text-sm shrink-0 leading-tight">•</span>
              <div className="flex-1">{formatInline(bulletText)}</div>
            </div>
          );
        }

        // Numbered list (e.g. "1. ")
        const numberedMatch = trimmed.match(/^(\d+)\.\s*(.*)/);
        if (numberedMatch) {
          return (
            <div key={index} className="flex items-start gap-2 mr-1">
              <span className="px-1.5 py-0.2 rounded-md bg-pink-100 text-pink-700 font-mono font-bold text-xs shrink-0 mt-0.5">
                {numberedMatch[1]}
              </span>
              <div className="flex-1">{formatInline(numberedMatch[2])}</div>
            </div>
          );
        }

        // Code / Mechanism / Formula block
        if (trimmed.startsWith('```') || trimmed.endsWith('```')) {
          const codeContent = trimmed.replace(/```[a-z]*/g, '');
          return (
            <div key={index} className="p-2.5 rounded-xl bg-slate-900 text-pink-200 font-mono text-xs overflow-x-auto my-1.5 border border-pink-300/30">
              {codeContent}
            </div>
          );
        }

        // Normal paragraph
        return (
          <p key={index} className="text-slate-800">
            {formatInline(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

// Formats inline elements like **bold**, *italic*, chemical arrows, and formulas
function formatInline(str) {
  if (!str) return '';

  // Replace common chemical arrows
  let processed = str
    .replace(/->/g, ' ➔ ')
    .replace(/=>/g, ' ➔ ')
    .replace(/<=>/g, ' ⇌ ');

  // Split by bold (**bold**)
  const parts = processed.split(/(\*\*.*?\*\*)/g);

  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-pink-900">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Split by code (`code`)
    const codeParts = part.split(/(`.*?`)/g);
    return codeParts.map((subPart, j) => {
      if (subPart.startsWith('`') && subPart.endsWith('`')) {
        return (
          <code key={j} className="px-1.5 py-0.5 rounded-md bg-pink-100/80 text-pink-800 font-mono text-xs font-semibold">
            {subPart.slice(1, -1)}
          </code>
        );
      }

      return subPart;
    });
  });
}
