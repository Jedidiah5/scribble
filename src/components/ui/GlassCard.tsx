import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
};

export function GlassCard({
  children,
  className = "",
  as: Tag = "div",
}: Props) {
  return <Tag className={`glass rounded-2xl ${className}`.trim()}>{children}</Tag>;
}
