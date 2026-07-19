import { cva } from "class-variance-authority";

export const progressBarVariants = cva("bg-slate-700 rounded overflow-hidden", {
  variants: {
    size: {
      sm: "h-1",
      md: "h-1.5",
    },
  },
  defaultVariants: {
    size: "md",
  },
});
