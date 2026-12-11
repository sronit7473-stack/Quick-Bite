import { Link } from "react-router-dom";

const NotFound = () => (
  <div className="max-w-md mx-auto px-4 py-24 text-center">
    <p className="font-display text-7xl text-chili">404</p>
    <h1 className="font-display text-2xl text-ink mt-2">This page isn't on the menu</h1>
    <p className="text-ink/60 text-sm mt-2">
      The page you're looking for doesn't exist or has moved.
    </p>
    <Link
      to="/"
      className="inline-block mt-6 bg-chili hover:bg-chili-dark text-paper text-sm px-5 py-2.5 rounded-md transition-colors"
    >
      Back to home
    </Link>
  </div>
);

export default NotFound;
