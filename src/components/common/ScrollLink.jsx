"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

function normalizePath(path) {
  const normalizedPath = path.replace(/\/+$/, "");
  return normalizedPath || "/";
}

function getTargetDetails(href, currentPath) {
  if (typeof href !== "string") {
    const hasQuery =
      Boolean(href.search) ||
      Boolean(href.query && Object.keys(href.query).length > 0);

    return {
      pathname: href.pathname || currentPath,
      hasQuery,
      hasHash: Boolean(href.hash),
    };
  }

  const target = new URL(href, window.location.href);

  return {
    pathname: target.pathname,
    hasQuery: Boolean(target.search),
    hasHash: Boolean(target.hash),
  };
}

function isUnmodifiedLeftClick(event, target, download) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    (!target || target === "_self") &&
    !download
  );
}

export default function ScrollLink({ href, onClick, ...linkProps }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleClick = (event) => {
    onClick?.(event);

    if (event.defaultPrevented || !isUnmodifiedLeftClick(event, linkProps.target, linkProps.download)) {
      return;
    }

    const target = getTargetDetails(href, pathname);
    if (normalizePath(target.pathname) !== normalizePath(pathname)) return;

    if (target.hasHash) return;

    event.preventDefault();

    if (target.hasQuery) {
      router.push(href, { scroll: false });
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo({
          top: 0,
          left: 0,
          behavior: "smooth",
        });
      });
    });
  };

  return <Link {...linkProps} href={href} onClick={handleClick} />;
}
