import type { SectionTheme } from "./sheet";

/** Each section's `--hero` in globals.css, which a <meta> tag cannot read. */
const COLORS: Record<SectionTheme, { light: string; dark: string }> = {
  "theme-horizon": { light: "#047857", dark: "#065f46" },
  "theme-short": { light: "#c4002b", dark: "#9f0f2c" },
  "theme-empty": { light: "#3f3f46", dark: "#333338" },
  "theme-flow": { light: "#5b21b6", dark: "#4c1d95" },
  "theme-bills": { light: "#075985", dark: "#0c4a6e" },
  "theme-activity": { light: "#0f0f0f", dark: "#272727" },
};

/** Runs the screen's colour up behind the phone's status bar. */
export function ThemeColor({ theme }: { theme: SectionTheme }) {
  const { light, dark } = COLORS[theme];

  return (
    <>
      <meta name="theme-color" media="(prefers-color-scheme: light)" content={light} />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content={dark} />
    </>
  );
}
