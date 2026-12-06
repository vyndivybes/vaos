// VAOS Design System — TypeScript Definitions
// Auto-generated from design tokens. Do not edit directly.

declare namespace VAOSDesignTokens {
  interface ColorScale {
    50: string; 100: string; 200: string; 300: string; 400: string;
    500: string; 600: string; 700: string; 800: string; 900: string; 950: string;
  }

  interface PrimitiveTokens {
    color: { neutral: ColorScale; cyan: ColorScale; blue: ColorScale; indigo: ColorScale;
      purple: ColorScale; amber: ColorScale; emerald: ColorScale; red: ColorScale;
      rose: ColorScale; slate: ColorScale; zinc: ColorScale; };
    spacing: Record<string, string>;
    typography: { fontFamily: Record<string, string>; fontWeight: Record<string, string>;
      fontSize: Record<string, { value: string; lineHeight: string; letterSpacing: string }>;
      lineHeight: Record<string, string>; letterSpacing: Record<string, string>; };
    borderRadius: Record<string, string>;
    borderWidth: Record<string, string>;
    shadow: Record<string, string>;
    opacity: Record<string, string>;
    zIndex: Record<string, string | number>;
    transition: { duration: Record<string, string>; easing: Record<string, string>; };
    breakpoints: Record<string, { value: string; description: string }>;
    motion: Record<string, any>;
  }

  interface SemanticTokens {
    color: { canvas: Record<string, string>; surface: Record<string, string>;
      border: Record<string, string>; text: Record<string, string>;
      accent: Record<string, string>; status: Record<string, any>;
      interactive: Record<string, any>; overlay: Record<string, string>;
      dataViz: { categorical: string[]; sequential: string[]; diverging: string[] }; };
    shadow: { elevation: Record<string, string>; glass: Record<string, string>;
      glow: Record<string, string>; };
    blur: Record<string, string>;
  }

  type ThemeName = 'executive' | 'galactic' | 'industrial' | 'obsidian' | 'spatial-glass';

  interface ThemeTokens extends SemanticTokens {
    name: ThemeName;
    displayName: string;
    description: string;
    mode: "dark" | "light" | "both";
    effects?: Record<string, string>;
  }
}

declare module "vaos/design-tokens" {
  export const primitiveTokens: VAOSDesignTokens.PrimitiveTokens;
  export const semanticTokens: VAOSDesignTokens.SemanticTokens;
  export const themes: Record<VAOSDesignTokens.ThemeName, VAOSDesignTokens.ThemeTokens>;
  export function getTheme(name: VAOSDesignTokens.ThemeName): VAOSDesignTokens.ThemeTokens;
  export function getCSSVariables(themeName: VAOSDesignTokens.ThemeName): Record<string, string>;
}
