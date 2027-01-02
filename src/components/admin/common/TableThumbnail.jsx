"use client";

import { useState } from "react";
import Image from "next/image";
import { FiImage } from "react-icons/fi";

// The 48px picture used in admin tables, with a neutral box when there is no
// image or it fails to load.
export default function TableThumbnail({ src }) {
  // Remembering which URL failed lets a replacement URL load again.
  const [failedSrc, setFailedSrc] = useState(null);

  return (
    <span className="relative block h-12 w-12 overflow-hidden bg-[#F5EBDD]">
      {src && src !== failedSrc ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="48px"
          unoptimized
          className="object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <FiImage
          aria-hidden="true"
          className="absolute inset-0 m-auto h-5 w-5 text-[#CDBBA5]"
        />
      )}
    </span>
  );
}
