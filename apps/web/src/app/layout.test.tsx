import { describe, expect, it } from "vitest";
import RootLayout from "./layout";
import nextConfig from "../../next.config";

describe("root development shell", () => {
  it("tolerates browser-extension attributes on the html element", () => {
    const root = RootLayout({ children: null });
    expect(root.props.suppressHydrationWarning).toBe(true);
  });

  it("disables the Next.js development indicator", () => {
    expect(nextConfig.devIndicators).toBe(false);
  });
});
