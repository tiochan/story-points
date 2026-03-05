import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      animation: {
        'spin-slow': 'spin 3s ease-out forwards',
        'pulse-subtle': 'pulse 2s ease-in-out infinite',
        'bounce-subtle': 'bounce 1s ease-in-out 3',
      },
      transitionDuration: {
        '3000': '3000ms',
      },
    },
  },
  plugins: [],
} satisfies Config;