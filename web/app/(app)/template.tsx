import { Travel } from "@/components/Travel";

// A template remounts on navigation (a layout does not), which is what lets the page's enter and exit play.
export default function Template({ children }: { children: React.ReactNode }) {
  return <Travel><div>{children}</div></Travel>;
}
