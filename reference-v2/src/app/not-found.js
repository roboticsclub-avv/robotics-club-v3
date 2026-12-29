import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[var(--bg-primary)] text-[var(--text-primary)] font-inter">
      <p className="text-xs font-mono uppercase tracking-widest text-[var(--accent-orange)] mb-3 font-semibold">
        HTTP 404
      </p>
      <h1 className="text-3xl sm:text-4xl font-bold font-orbitron mb-3 tracking-tight">
        Page Not Found
      </h1>
      <p className="text-[var(--text-secondary)] text-sm mb-8 max-w-sm leading-relaxed">
        The page you requested does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="min-h-[44px] inline-flex items-center px-6 py-2.5 bg-[var(--accent-orange)] hover:brightness-105 text-white font-semibold font-orbitron rounded-lg text-xs tracking-wider transition-all"
      >
        ← Back to Home
      </Link>
    </div>
  );
}
