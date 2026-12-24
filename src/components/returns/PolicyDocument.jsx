import { buildPolicySections, parseInline } from "@/lib/policyContent";

const bodyText = "font-sans text-sm leading-7 text-[#6B5A4E]";

export function Inline({ text }) {
  return parseInline(text).map((part, index) => {
    let node = part.text;
    if (part.bold) node = <strong className="font-bold text-[#21130D]">{node}</strong>;
    if (part.italic) node = <em>{node}</em>;
    if (part.href) {
      const external = /^https?:/i.test(part.href);
      node = (
        <a
          href={part.href}
          className="text-[#9A6F12] underline underline-offset-2 hover:text-[#21130D]"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {node}
        </a>
      );
    }
    return <span key={index}>{node}</span>;
  });
}

// Renders parsed blocks as ordinary React elements. Nothing here uses
// dangerouslySetInnerHTML, so policy text can never inject markup.
export function PolicyBlocks({ blocks }) {
  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading":
            return (
              <h3 key={index} className="pt-2 font-heading text-lg text-[#21130D] sm:text-xl">
                <Inline text={block.text} />
              </h3>
            );
          case "ul":
            return (
              <ul key={index} className={`${bodyText} space-y-2`}>
                {block.items.map((item, i) => (
                  <li key={i} className="flex gap-3">
                    <span aria-hidden="true" className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#C99524]" />
                    <span className="min-w-0"><Inline text={item} /></span>
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={index} className={`${bodyText} space-y-3`}>
                {block.items.map((item, i) => (
                  <li key={i} className="flex gap-3">
                    <span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#C99524] text-[11px] font-bold text-[#9A6F12]">
                      {i + 1}
                    </span>
                    <span className="min-w-0 pt-px"><Inline text={item} /></span>
                  </li>
                ))}
              </ol>
            );
          case "note":
            return (
              <p key={index} className={`${bodyText} border-l-2 border-[#C99524] bg-[#F5EBDD]/70 px-4 py-3`}>
                <Inline text={block.text} />
              </p>
            );
          case "hr":
            return <hr key={index} className="border-[#E5D8C8]" />;
          default:
            return (
              <p key={index} className={bodyText}>
                <Inline text={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
}

// One policy section: verified rules in a highlighted card, then admin text.
export function SectionBody({ section, policy }) {
  const isVersion = section.id === "policy-version";
  return (
    <div className="space-y-5">
      {section.facts.length > 0 && (
        <div className="border-l-2 border-[#C99524] bg-[#F5EBDD]/70 px-4 py-4 sm:px-5">
          <p className="mb-2 font-sans text-[9px] font-bold tracking-[0.22em] text-[#9A6F12]">KEY POINTS</p>
          <ul className={`${bodyText} space-y-2`}>
            {section.facts.map((fact) => (
              <li key={fact} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#C99524]" />
                <span className="min-w-0">{fact}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {section.blocks.length > 0 && <PolicyBlocks blocks={section.blocks} />}
      {isVersion && policy && (
        <p className={bodyText}>
          Each request keeps a copy of the policy that applied when it was submitted, so a later policy change does not alter an existing request.
        </p>
      )}
    </div>
  );
}

// Compact, non-animated rendering used by the admin live preview.
export function PolicyPreview({ policy }) {
  const sections = buildPolicySections(policy);
  return (
    <div className="space-y-6">
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={`preview-${section.id}`} className="border-b border-[#E5D8C8] pb-6 last:border-0">
          <h4 id={`preview-${section.id}`} className="mb-3 font-heading text-xl text-[#21130D]">
            {section.title}
          </h4>
          <SectionBody section={section} policy={policy} />
        </section>
      ))}
    </div>
  );
}
