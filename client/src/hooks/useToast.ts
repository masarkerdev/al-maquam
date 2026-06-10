/**
 * Minimal toast hook — replace with shadcn Sonner or your preferred library.
 * For now displays browser-native alerts in dev; in prod wire up a real toaster.
 */
export function useToast() {
  const toast = (opts: { title: string; description?: string; variant?: 'default' | 'destructive' }) => {
    if (import.meta.env.DEV) {
      // In dev: console message
      console[opts.variant === 'destructive' ? 'error' : 'log'](
        `[toast] ${opts.title}${opts.description ? ': ' + opts.description : ''}`,
      );
    }
  };

  return { toast };
}
