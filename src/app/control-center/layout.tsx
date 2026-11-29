import type { Metadata } from "next";
import ControlShell from "./ControlShell";
import "./control.css";

export const metadata: Metadata = {
  title: "Control Center | Pneuma",
  robots: { index: false, follow: false },
};

export default function ControlLayout({ children }: { children: React.ReactNode }) {
  return <ControlShell>{children}</ControlShell>;
}
