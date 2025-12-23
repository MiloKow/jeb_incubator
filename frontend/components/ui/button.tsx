import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'hero' | 'secondary' | 'ghost' | 'outline';
  size?: 'default' | 'lg' | 'icon';
  borderRadius?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  children: React.ReactNode;
}

export const Button = ({
  className,
  variant = "hero",
  size = "default",
  borderRadius = "full",
  children,
  ...props
}: ButtonProps) => {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center transition-all duration-300 ease-in-out transform cursor-pointer", // <- transition globale et transform
        variant === "hero" && "bg-[#C174F2] hover:bg-[#CB90F1] text-white ",
        variant === "secondary" && "bg-white/10 hover:bg-white/20 text-white border-white/30 ",
        variant === "ghost" && "hover:bg-gray-100/10 text-gray-600 hover:text-gray-900 ",
        variant === "outline" && "border border-gray-200 bg-white hover:bg-gray-100 text-gray-600",
        size === "lg" && "text-lg px-8 py-4",
        size === "default" && "px-6 py-3",
        size === "icon" && "h-9 w-9 p-0",
        borderRadius === "none" && "rounded-none",
        borderRadius === "sm" && "rounded-sm",
        borderRadius === "md" && "rounded-md",
        borderRadius === "lg" && "rounded-lg",
        borderRadius === "full" && "rounded-full",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};
