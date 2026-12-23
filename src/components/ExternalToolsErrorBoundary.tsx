/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface Props {
  children: ReactNode;
  onRetry?: () => void;
}

interface State {
  hasError: boolean;
  error?: Error;
  retryCount: number;
}

/**
 * Specialized Error Boundary for External Tools section
 * Provides specific error handling and recovery options for external tools functionality
 */
class ExternalToolsErrorBoundary extends Component<Props, State> {
  private maxRetries = 3;

  constructor(props: Props) {
    super(props);
    this.state = { 
      hasError: false, 
      retryCount: 0 
    };
  }

  /**
   * Update state so the next render will show the fallback UI
   */
  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  /**
   * Log error information when an error is caught
   */
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ExternalTools ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error
    });

    // Log to external service in production
    if (process.env.NODE_ENV === 'production') {
      // You could send this to an error tracking service like Sentry
      console.error('External Tools Error:', {
        error: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Handle retry attempt
   */
  private handleRetry = () => {
    const { retryCount } = this.state;
    
    if (retryCount < this.maxRetries) {
      this.setState(prevState => ({
        hasError: false,
        error: undefined,
        retryCount: prevState.retryCount + 1
      }));

      // Call the onRetry callback if provided
      if (this.props.onRetry) {
        this.props.onRetry();
      }
    } else {
      // Max retries reached, reload the page
      window.location.reload();
    }
  };

  /**
   * Reload the page
   */
  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const { retryCount } = this.state;
      const canRetry = retryCount < this.maxRetries;

      return (
        <div className="flex min-h-screen items-center justify-center bg-amber-50/60 p-4 dark:bg-zinc-950">
          <Card className="w-full max-w-lg rounded-xl shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-[5px] bg-zinc-950 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]">
                <AlertTriangle className="h-8 w-8 text-amber-300 dark:text-zinc-950" aria-hidden="true" />
              </div>
              <CardTitle className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                External Tools Unavailable
              </CardTitle>
              <CardDescription className="leading-relaxed text-zinc-600 dark:text-zinc-400">
                We&apos;re having trouble loading the external tools directory. This might be due to a network issue or temporary service disruption.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <div className="rounded-lg border border-black/10 bg-amber-50/60 p-4 dark:border-white/10 dark:bg-zinc-950/50">
                  <h4 className="mb-2 text-sm font-bold text-zinc-950 dark:text-zinc-50">
                    Error Details (Development Only):
                  </h4>
                  <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-red-700 dark:text-red-300">
                    {this.state.error.toString()}
                  </pre>
                  {retryCount > 0 && (
                    <p className="mt-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                      Retry attempt: {retryCount}/{this.maxRetries}
                    </p>
                  )}
                </div>
              )}
              
              <div className="space-y-3">
                <div className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  <p className="mb-2">What you can try:</p>
                  <ul className="ml-4 list-disc list-inside space-y-1 marker:text-amber-500">
                    <li>Check your internet connection</li>
                    <li>Try refreshing the page</li>
                    <li>Contact support if the problem persists</li>
                  </ul>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                {canRetry && (
                  <Button
                    onClick={this.handleRetry}
                    variant="default"
                    className="flex-1 font-bold transition-transform hover:-translate-y-px focus-visible:ring-amber-500 bg-zinc-950 text-amber-300 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Try Again ({this.maxRetries - retryCount} left)
                  </Button>
                )}
                <Button
                  onClick={this.handleReload}
                  variant="outline"
                  className="flex-1 border-black/15 font-bold text-zinc-800 hover:border-amber-500 hover:bg-amber-50 hover:text-zinc-950 focus-visible:ring-amber-500 dark:border-white/15 dark:text-zinc-100 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reload Page
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ExternalToolsErrorBoundary;
