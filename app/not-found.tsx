import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <h1>Wrong path.</h1>
      <p>There’s nothing up here.</p>
      <Link className="button" href="/">Back to today’s walk</Link>
    </main>
  );
}
