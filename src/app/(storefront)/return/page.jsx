import { Suspense } from "react";
import ReturnPageContent from "@/components/returns/ReturnPageContent";

export const metadata = {
  title: "Returns | Shringar General Store",
  description: "Report a wrong or damaged item, or request a return, from Shringar General Store.",
};

export default function ReturnPage() {
  return (
    <Suspense fallback={null}>
      <ReturnPageContent />
    </Suspense>
  );
}
