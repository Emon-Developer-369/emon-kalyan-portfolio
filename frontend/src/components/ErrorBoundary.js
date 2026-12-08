import { Component } from "react";

export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#070707] px-6 text-center font-mono text-sm text-zinc-400">
          Something broke on this page. A refresh should bring the ember back.
        </div>
      );
    }
    return this.props.children;
  }
}
