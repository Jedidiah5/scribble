import type { HTMLAttributes, ReactNode } from "react";

type Props = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

export function GlassSheet({ children, className = "", ...rest }: Props) {
  return (
    <div className={`glass-strong rounded-3xl ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
