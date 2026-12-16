import SparkleLoader from "@/components/common/SparkleLoader";

// The single full-screen loading experience for the storefront: glass cover +
// large SparkleLoader. Used by the page transition, the root loading fallback
// and in-page full-screen loading states, so they always look identical.
//   variant="transition"  page-navigation cover (PageTransition)
//   variant="route"       Suspense/loading fallbacks (reload, direct URL, slow route)
export default function FullScreenLoader({
  variant = "route",
  text = "Loading...",
  delayed = false,
  className = "",
  ...props
}) {
  return (
    <div
      data-sparkle-cover={variant}
      className={`sgs-fullscreen-loader fixed inset-0 z-[110] flex items-center justify-center overflow-hidden bg-[#FBF8F2]/85 backdrop-blur-xl ${
        delayed ? "sgs-sparkle-delayed" : ""
      } ${className}`}
      {...props}
    >
      <SparkleLoader size="large" showText text={text} />
    </div>
  );
}
