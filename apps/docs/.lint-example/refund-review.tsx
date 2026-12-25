// A deliberately broken screen. It is never imported or built. The docs site lints this folder with
// `node packages/ui/scripts/lint-ui.mjs --dir=apps/docs/.lint-example` when it is built, and shows the output on
// /for-agents; apps/docs/test/agent-files.test.ts checks that each rule below still fails. `pnpm ui:lint` skips it,
// because lint-ui skips directories that start with a dot. Do not fix it.
export function RefundReview({ score }: { score: number }) {
  return (
    <div className="flex flex-col gap-lg">
      <div aria-hidden="true" className="absolute bg-glow-primary/60 blur-3xl" />
      <h2 className="text-2xl font-bold">Refund review</h2>
      <p className="p-4 text-red-500">Model certainty</p>
      <span className="bg-confidence-high">{score}</span>
      <div className="rounded-control border-[#e3eaf5]">Refund of 42.00 EUR to the card ending 4242</div>
      <button className="rounded-control bg-interactive-primary">Approve refund</button>
    </div>
  );
}
