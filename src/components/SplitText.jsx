import { Fragment } from "react";

// Renders a heading whose words can rise like shoots. Screen readers get
// the plain sentence; the split words are decorative.
export default function SplitText({ as: Tag = "h2", text, className, ...rest }) {
  const words = text.split(/\s+/);
  return (
    <Tag className={className} data-split {...rest}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className="split-mask">
              <span className="split-word">{w}</span>
            </span>
            {/* The space sits outside the mask so it isn't collapsed away */}
            {i < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
