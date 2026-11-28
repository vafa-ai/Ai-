import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  code: string;
  language: string;
  filename: string;
  copyLabel: string;
  copiedLabel: string;
}

export function CodeBlock({ code, language, filename, copyLabel, copiedLabel }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored safely
    }
  };

  const lines = code.split('\n');

  return (
    <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-[#0B1426]">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#101B33]">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono">
          <span>{filename}</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-500 dark:text-slate-400">{language}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? copiedLabel : copyLabel}</span>
        </button>
      </div>
      <div className="overflow-x-auto p-4 text-xs leading-6 font-mono text-slate-800 dark:text-slate-200" dir="ltr">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} className="hover:bg-slate-100/60 dark:hover:bg-slate-800/40">
                <td className="select-none text-slate-400 dark:text-slate-600 pr-4 text-right w-10 tabular-nums align-top">
                  {idx + 1}
                </td>
                <td className="whitespace-pre">{line}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
