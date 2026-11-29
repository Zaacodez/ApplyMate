import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
        neutral: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
        success: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
        warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
        danger: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
      }
    },
    defaultVariants: {
      variant: 'neutral'
    }
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
