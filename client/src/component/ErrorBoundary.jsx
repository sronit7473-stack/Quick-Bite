import { Component } from "react";

// Catches render errors so one broken page doesn't blank the whole app.
class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("UI error:", error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper px-4">
        <div className="max-w-sm text-center">
          <p className="font-display text-3xl text-ink">Something went wrong</p>
          <p className="text-ink/60 text-sm mt-2">
            An unexpected error happened. Reloading usually fixes it.
          </p>
          <button
            onClick={() => window.location.assign("/")}
            className="mt-5 bg-chili hover:bg-chili-dark text-paper text-sm px-5 py-2.5 rounded-md"
          >
            Back to home
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
