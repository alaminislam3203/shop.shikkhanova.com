import localFont from "next/font/local";

// Font paths relative to this file (src/app/) so next/font resolves them reliably
export const liAdorNoirritFonts = localFont({
  src: [
    {
      path: "./fonts/Li Ador Noirrit/Li Ador Noirrit Light.ttf",
      weight: "300",
      style: "normal",
    },
    {
      path: "./fonts/Li Ador Noirrit/Li Ador Noirrit Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/Li Ador Noirrit/Li Ador Noirrit SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/Li Ador Noirrit/Li Ador Noirrit Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-liAdorNoirrit",
  display: "swap",
});

// Backward-compatible alias
export const hindSiliguriFonts = liAdorNoirritFonts;
