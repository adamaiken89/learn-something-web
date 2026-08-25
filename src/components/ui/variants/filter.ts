import { cva } from "class-variance-authority";

export const filterVariants = cva("min-h-[36px] px-3 py-1.5 text-xs rounded transition-colors", {
  variants: {
    active: {
      true: "bg-indigo-600 text-white",
      false: "bg-gray-700 hover:bg-gray-600",
    },
  },
  defaultVariants: {
    active: false,
  },
});
