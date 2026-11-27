export function AuthDivider() {
  return (
    <div className="relative py-1">
      <div className="absolute inset-0 flex items-center" aria-hidden>
        <span className="w-full border-t border-zinc-200" />
      </div>
      <div className="relative flex justify-center text-xs font-medium uppercase tracking-wider text-zinc-400">
        <span className="bg-white px-3">or</span>
      </div>
    </div>
  );
}