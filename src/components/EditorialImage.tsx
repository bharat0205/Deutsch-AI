import React, { useState } from "react";
import { BookOpen } from "lucide-react";

interface EditorialImageProps {
  src?: string;
  alt: string;
  level: string;
  topic: string;
  className?: string;
  compact?: boolean;
}

export const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  level,
  topic,
  className = "",
  compact = false,
}) => {
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        className={`relative flex flex-col justify-between bg-[#F0EFEA] border border-[#E5E7EB] overflow-hidden ${
          compact ? "p-4" : "p-6"
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex items-center justify-between text-xs text-[#525B68]">
          <span className="font-mono tabular-nums font-medium text-[#162B49]">{level}</span>
          <BookOpen className="w-4 h-4 text-[#3B5B7E]" aria-hidden="true" />
        </div>
        <div className="mt-4">
          <div className="text-[11px] text-[#525B68]">{topic}</div>
          <div className={`font-editorial text-[#162B49] leading-snug mt-1 ${compact ? "text-base" : "text-xl"}`}>
            {alt}
          </div>
        </div>
        <div
          aria-hidden="true"
          className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full border border-[#D8DDE6] opacity-70 pointer-events-none"
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#ECEBE6] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setErrored(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
};
