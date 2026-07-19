import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg transition-colors active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary: "bg-indigo-600 text-white hover:bg-indigo-500",
        secondary: "bg-slate-700 text-slate-200 hover:bg-slate-600",
        danger: "bg-red-700 text-white hover:bg-red-600",
        ghost: "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50",
        toggle: "bg-slate-700 text-slate-200 hover:bg-slate-600",
        toggleActive: "bg-indigo-600 text-white",
      },
      size: {
        sm: "px-2 py-0.5 text-xs",
        md: "px-3 py-1.5 text-sm",
        lg: "px-4 py-2 text-sm",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  ref?: React.Ref<HTMLButtonElement>;
  loading?: boolean;
}

export const Button = ({
  ref,
  className,
  variant,
  size,
  loading,
  children,
  disabled,
  ...props
}: ButtonProps) => {
  return (
    <button
      ref={ref}
      className={buttonVariants({ variant, size, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="animate-spin inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
      ) : null}
      {children}
    </button>
  );
};

Button.displayName = "Button";
