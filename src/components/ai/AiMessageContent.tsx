import React from 'react';

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-black/10 dark:bg-white/10 px-1 py-0.5 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function normalizePriorityDisplayText(raw: string): string {
  return raw
    .replace(/\bIMPORTANT\b/g, 'High')
    .replace(/\bNORMAL\b/g, 'Medium');
}

/**
 * Safe React renderer for IntelliFile RAG / SLM assistant responses supporting bold, italics,
 * inline code, bullet points, numbered steps, and High/Medium priority label normalization.
 */
export function AiMessageContent({ text }: { text: string }) {
  const lines = normalizePriorityDisplayText(text).split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        if (/^[•*-]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-current opacity-65 shrink-0" />
              <span>{renderInlineFormatting(trimmed.replace(/^[•*-]\s+/, ''))}</span>
            </div>
          );
        }

        const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="font-semibold shrink-0">{numMatch[1]}</span>
              <span>{renderInlineFormatting(numMatch[2])}</span>
            </div>
          );
        }

        if (/^#{1,3}\s+/.test(trimmed)) {
          return (
            <p key={idx} className="font-bold text-[15px] pt-1">
              {renderInlineFormatting(trimmed.replace(/^#{1,3}\s+/, ''))}
            </p>
          );
        }

        return <p key={idx}>{renderInlineFormatting(trimmed)}</p>;
      })}
    </div>
  );
}
