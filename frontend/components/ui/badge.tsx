import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'outline';
  children: React.ReactNode;
}

export const Badge = ({
  className,
  variant = 'default',
  children,
  ...props
}: BadgeProps) => {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
        variant === 'default' && "bg-[#C174F2] text-white",
        variant === 'secondary' && "bg-gray-100 text-gray-900",
        variant === 'outline' && "border border-gray-200 text-gray-900",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
