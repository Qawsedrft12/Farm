import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'حدث خطأ غير متوقع.' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="flex h-[100dvh] w-screen flex-col items-center justify-center bg-[#141712] p-6 text-center text-[#f4f1e8]"
        >
          <h2 className="font-display text-2xl font-bold text-[#e2a735]">تعذّر إكمال العرض</h2>
          <p className="mt-2 max-w-md text-xs text-[#c7c1b2]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 cursor-pointer rounded-md bg-[#e2a735] px-5 py-2.5 text-sm font-bold text-[#171812] hover:bg-[#eab64d]"
          >
            إعادة تحميل اللعبة
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
