export type ToastType = 'info' | 'success' | 'warning' | 'error';

export type Toast = {
  id: number;
  type: ToastType;
  message: string;
};

type ToastListener = (toasts: Toast[]) => void;

class ToastStore {
  private toasts: Toast[] = [];
  private listeners: ToastListener[] = [];
  private toastId = 0;

  subscribe(listener: ToastListener) {
    this.listeners.push(listener);
    listener(this.toasts);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l(this.toasts));
  }

  show(message: string, type: ToastType = 'info') {
    const id = ++this.toastId;
    this.toasts = [...this.toasts, { id, type, message }];
    this.notify();
    setTimeout(() => this.remove(id), 4000);
  }

  remove(id: number) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  }
}

export default ToastStore;
