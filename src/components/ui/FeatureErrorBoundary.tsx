import { Component, type ErrorInfo, type ReactNode } from 'react';

interface FeatureErrorBoundaryProps {
  featureName: string;
  fallback?: ReactNode;
  children: ReactNode;
}

interface FeatureErrorBoundaryState {
  hasError: boolean;
}

/**
 * Isolates runtime render errors inside an individual section, route, or admin tab
 * so failures in one feature never unmount the rest of the website.
 */
export class FeatureErrorBoundary extends Component<
  FeatureErrorBoundaryProps,
  FeatureErrorBoundaryState
> {
  state: FeatureErrorBoundaryState = {
    hasError: false
  };

  static getDerivedStateFromError(): FeatureErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[${this.props.featureName}] runtime error:`, error, info.componentStack);
  }

  private handleRetry = () => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback !== undefined) {
      return this.props.fallback;
    }

    return (
      <div
        role="alert"
        className="mx-auto my-8 max-w-2xl rounded-[8px] border border-border bg-white px-6 py-5 text-center shadow-xs"
      >
        <p className="m-0 text-sm font-medium text-ink">
          {this.props.featureName} is temporarily unavailable.
        </p>
        <button
          type="button"
          onClick={this.handleRetry}
          className="mt-3 inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-[6px] border border-border bg-surface px-4 text-xs font-semibold text-navy transition-colors hover:border-navy"
        >
          Retry
        </button>
      </div>
    );
  }
}
