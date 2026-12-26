import type { SectionTheme } from "./sheet";

/** Each section's `--hero` in globals.css, which a <meta> tag cannot read. */
const COLORS: Record<SectionTheme, { light: string; dark: string }> = {
  "theme-horizon": { light: "#047857", dark: "#065f46" },
  "theme-short": { light: "#c4002b", dark: "#9f0f2c" },
  "theme-empty": { light: "#3f3f46", dark: "#333338" },
  "theme-flow": { light: "#5b21b6", dark: "#4c1d95" },
  "theme-bills": { light: "#075985", dark: "#0c4a6e" },
  "theme-math": { light: "#9a3412", dark: "#7c2d12" },
  "theme-activity": { light: "#0f0f0f", dark: "#272727" },
};

/**
 * Runs the screen's colour up behind the phone's status bar. Android reads
 * `theme-color`; iOS 26 and later ignore it and use the page's own background.
 */
export function ThemeColor({ theme }: { theme: SectionTheme }) {
  const { light, dark } = COLORS[theme];

  return (
    <>
      <meta name="theme-color" media="(prefers-color-scheme: light)" content={light} />
      <meta name="theme-color" media="(prefers-color-scheme: dark)" content={dark} />
      <style>{`
        @media (width < 64rem) {
          html, body { background-color: ${light}; }
          @media (prefers-color-scheme: dark) {
            html, body { background-color: ${dark}; }
          }
        }
      `}</style>
    </>
  );
}
