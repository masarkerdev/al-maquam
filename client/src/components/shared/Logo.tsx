import { cn } from '@/lib/utils';
import { APP_NAME, APP_SHORT } from '@/lib/constants';

interface LogoProps {
  collapsed?: boolean;
  className?: string;
}

export function Logo({ collapsed, className }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      {/* Emblem */}
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-white text-sm font-bold shadow-md">
        {APP_SHORT}
      </div>
      {/* Name */}
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold text-sidebar-text-active">
            Al Maqam
          </span>
          <span className="text-[11px] text-sidebar-text tracking-wide uppercase">
            Foundation
          </span>
        </div>
      )}
    </div>
  );
}
