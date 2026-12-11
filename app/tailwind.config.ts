import type { Config } from "tailwindcss";
import darkRemap from "./tailwind/darkRemapPlugin";
import colors from "tailwindcss/colors";

export default {
	darkMode: ["class"],
	content: [
		"./index.html",
		"./src/**/*.{ts,tsx,js,jsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: {
				DEFAULT: '1rem',
				sm: '1.5rem',
				lg: '2rem'
			},
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			colors: {
				// Brand red — taken from the logo (#DA251C)
				brand: {
					50: '#FEF3F2',
					100: '#FDE4E2',
					// Brand red lifted for text on dark surfaces (footer, dark theme)
					400: '#F2675F',
					600: '#DA251C',
					700: '#B51E17',
					DEFAULT: '#DA251C'
				},
				// Single neutral scale: use gray-* only (no slate-* / neutral-*)
				gray: colors.gray,
				// Light blue-grey surface used for chips / inputs / panels
				surface: {
					DEFAULT: '#ECF2F9',
					light: '#F4F8FB'
				},
				success: {
					50: '#F0FDF4',
					100: '#DCFCE7',
					200: '#BBF7D0',
					600: '#16A34A',
					700: '#15803D',
					800: '#166534',
					DEFAULT: '#16A34A',
					dark: '#15803D',
					light: '#DCFCE7',
					foreground: '#FFFFFF'
				},
				warning: {
					50: '#FEFCE8',
					100: '#FEF9C3',
					200: '#FEF08A',
					600: '#CA8A04',
					700: '#A16207',
					800: '#854D0E',
					DEFAULT: '#CA8A04',
					dark: '#854D0E',
					light: '#FEF9C3',
					foreground: '#FFFFFF'
				},
				info: {
					50: '#EFF6FF',
					100: '#DBEAFE',
					200: '#BFDBFE',
					600: '#2563EB',
					700: '#1D4ED8',
					800: '#1E40AF',
					DEFAULT: '#2563EB',
					dark: '#1E40AF',
					light: '#DBEAFE',
					foreground: '#FFFFFF'
				},
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				'corporate-red': {
					DEFAULT: 'hsl(var(--corporate-red))',
					dark: 'hsl(var(--corporate-red-dark))'
				},
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				// Error / invalid / delete red — keep separate from brand red
				destructive: {
					DEFAULT: 'hsl(var(--destructive) / <alpha-value>)',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			 boxShadow: {
        'card-hover': '0 4px 12px rgba(0, 0, 0, 0.1)',
      },
			transitionTimingFunction: {
				spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
				'out-soft': 'cubic-bezier(0.22, 1, 0.36, 1)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out'
			}
		}
	},
	plugins: [require("tailwindcss-animate"), darkRemap],
} satisfies Config;
