"use client";
import { Component } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

/**
 * ErrorBoundary — catches render errors and shows a fallback UI.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary]", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
          <AlertCircle size={24} className="text-red-500" />
        </div>
        <h3 className="text-base font-semibold text-slate-900 mb-1">
          Something went wrong
        </h3>
        <p className="text-sm text-slate-500 max-w-xs mb-6">
          {this.state.error?.message ||
            "An unexpected error occurred. Please try again."}
        </p>
        <button
          onClick={() => this.setState({ hasError: false, error: null })}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500"
        >
          <RefreshCw size={15} /> Try again
        </button>
      </div>
    );
  }
}
