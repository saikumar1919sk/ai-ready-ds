// Rule and contract text is written with `code` and **bold** marks. This shows them as type, and never as HTML.
const CODE = 'font-mono text-data text-text-primary';

export function InlineCode({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, index) => {
        if (part.startsWith('`')) return <code key={index} className={CODE}>{part.slice(1, -1)}</code>;
        if (part.startsWith('**')) return <strong key={index} className="font-medium text-text-primary">{part.slice(2, -2)}</strong>;
        return part;
      })}
    </>
  );
}
