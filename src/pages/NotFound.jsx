import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="wrap py-32">
      <h1 className="text-5xl font-semibold sm:text-7xl">Nothing grows here.</h1>
      <p className="mt-4 text-lg">This page doesn&rsquo;t exist.</p>
      <Link to="/" className="btn mt-8 bg-stem text-heart hover:bg-leaf">
        Back to the patch
      </Link>
    </section>
  );
}
