import { useState } from 'react';

const CopyKeyBadge = ({ joinKey, dark = false }) => {
  const [copied, setCopied] = useState(false);

  if (!joinKey) return null;

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(joinKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-mono ${
        dark
          ? 'bg-slate-800 border-slate-700 text-slate-200'
          : 'bg-slate-100 border-slate-200 text-slate-700'
      }`}
    >
      <span className="text-slate-400 font-sans">Key:</span>
      <span className="font-semibold tracking-wide select-all">{joinKey}</span>
      <button
        type="button"
        onClick={handleCopy}
        className={`font-sans font-medium underline ml-0.5 ${
          dark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'
        }`}
      >
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </span>
  );
};

export default CopyKeyBadge;
