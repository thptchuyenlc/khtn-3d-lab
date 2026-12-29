import { Fragment, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

/**
 * Hardened KaTeX renderer:
 * - Forces `trust: false` to block HTML/URL injection macros.
 * - On any render error, falls back to a safe React text node (NEVER raw string into dangerouslySetInnerHTML).
 */
export function SafeMath({
  tex,
  display = false,
  className = ''
}: {
  tex: string;
  display?: boolean;
  className?: string;
}) {
  const html = useMemo<string | null>(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
        trust: false
      });
    } catch {
      return null;
    }
  }, [tex, display]);

  if (html === null) {
    return <span className={`font-mono text-xs ${className}`}>{tex}</span>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** Parses inline `$...$` LaTeX tokens inside Vietnamese scientific text safely. */
export function SafeInlineText({
  text,
  className = ''
}: {
  text: string;
  className?: string;
}) {
  const parts = useMemo(() => text.split(/(\$[^$]+\$)/g), [text]);
  return (
    <span className={className}>
      {parts.map((part, i) =>
        part.startsWith('$') && part.endsWith('$') && part.length > 2 ? (
          <SafeMath key={i} tex={part.slice(1, -1)} />
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </span>
  );
}
