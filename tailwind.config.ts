import type { Config } from "tailwindcss";

export default {
    darkMode: ["class"],
    content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
  		fontFamily: {
  			serif: ['Times New Roman', 'Times', 'serif'],
  			sans: ['Times New Roman', 'Times', 'serif'],
  		},
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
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
  			},
  			'color-1': 'hsl(var(--color-1))',
  			'color-2': 'hsl(var(--color-2))',
  			'color-3': 'hsl(var(--color-3))',
  			'color-4': 'hsl(var(--color-4))',
  			'color-5': 'hsl(var(--color-5))'
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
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
  			},
  			rainbow: {
  				'0%': {
  					'background-position': '0%'
  				},
  				'100%': {
  					'background-position': '200%'
  				}
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out',
  			rainbow: 'rainbow var(--speed, 2s) infinite linear'
  		}
  	}
  },
  plugins: [
    require("tailwindcss-animate"),
    function({ addUtilities }: any) {
      const newUtilities = {
        // Force all text colors to white
        '.text-gray-50': { color: '#FFFFFF !important' },
        '.text-gray-100': { color: '#FFFFFF !important' },
        '.text-gray-200': { color: '#FFFFFF !important' },
        '.text-gray-300': { color: '#FFFFFF !important' },
        '.text-gray-400': { color: '#FFFFFF !important' },
        '.text-gray-500': { color: '#FFFFFF !important' },
        '.text-gray-600': { color: '#FFFFFF !important' },
        '.text-gray-700': { color: '#FFFFFF !important' },
        '.text-gray-800': { color: '#FFFFFF !important' },
        '.text-gray-900': { color: '#FFFFFF !important' },
        '.text-slate-50': { color: '#FFFFFF !important' },
        '.text-slate-100': { color: '#FFFFFF !important' },
        '.text-slate-200': { color: '#FFFFFF !important' },
        '.text-slate-300': { color: '#FFFFFF !important' },
        '.text-slate-400': { color: '#FFFFFF !important' },
        '.text-slate-500': { color: '#FFFFFF !important' },
        '.text-slate-600': { color: '#FFFFFF !important' },
        '.text-slate-700': { color: '#FFFFFF !important' },
        '.text-slate-800': { color: '#FFFFFF !important' },
        '.text-slate-900': { color: '#FFFFFF !important' },
        '.text-zinc-50': { color: '#FFFFFF !important' },
        '.text-zinc-100': { color: '#FFFFFF !important' },
        '.text-zinc-200': { color: '#FFFFFF !important' },
        '.text-zinc-300': { color: '#FFFFFF !important' },
        '.text-zinc-400': { color: '#FFFFFF !important' },
        '.text-zinc-500': { color: '#FFFFFF !important' },
        '.text-zinc-600': { color: '#FFFFFF !important' },
        '.text-zinc-700': { color: '#FFFFFF !important' },
        '.text-zinc-800': { color: '#FFFFFF !important' },
        '.text-zinc-900': { color: '#FFFFFF !important' },
        '.text-neutral-50': { color: '#FFFFFF !important' },
        '.text-neutral-100': { color: '#FFFFFF !important' },
        '.text-neutral-200': { color: '#FFFFFF !important' },
        '.text-neutral-300': { color: '#FFFFFF !important' },
        '.text-neutral-400': { color: '#FFFFFF !important' },
        '.text-neutral-500': { color: '#FFFFFF !important' },
        '.text-neutral-600': { color: '#FFFFFF !important' },
        '.text-neutral-700': { color: '#FFFFFF !important' },
        '.text-neutral-800': { color: '#FFFFFF !important' },
        '.text-neutral-900': { color: '#FFFFFF !important' },
        '.text-amber-50': { color: '#FFFFFF !important' },
        '.text-amber-100': { color: '#FFFFFF !important' },
        '.text-amber-200': { color: '#FFFFFF !important' },
        '.text-amber-300': { color: '#FFFFFF !important' },
        '.text-amber-400': { color: '#FFFFFF !important' },
        '.text-amber-500': { color: '#FFFFFF !important' },
        '.text-amber-600': { color: '#FFFFFF !important' },
        '.text-amber-700': { color: '#FFFFFF !important' },
        '.text-amber-800': { color: '#FFFFFF !important' },
        '.text-amber-900': { color: '#FFFFFF !important' },
        '.text-green-50': { color: '#FFFFFF !important' },
        '.text-green-100': { color: '#FFFFFF !important' },
        '.text-green-200': { color: '#FFFFFF !important' },
        '.text-green-300': { color: '#FFFFFF !important' },
        '.text-green-400': { color: '#FFFFFF !important' },
        '.text-green-500': { color: '#FFFFFF !important' },
        '.text-green-600': { color: '#FFFFFF !important' },
        '.text-green-700': { color: '#FFFFFF !important' },
        '.text-green-800': { color: '#FFFFFF !important' },
        '.text-green-900': { color: '#FFFFFF !important' },
        '.text-blue-50': { color: '#FFFFFF !important' },
        '.text-blue-100': { color: '#FFFFFF !important' },
        '.text-blue-200': { color: '#FFFFFF !important' },
        '.text-blue-300': { color: '#FFFFFF !important' },
        '.text-blue-400': { color: '#FFFFFF !important' },
        '.text-blue-500': { color: '#FFFFFF !important' },
        '.text-blue-600': { color: '#FFFFFF !important' },
        '.text-blue-700': { color: '#FFFFFF !important' },
        '.text-blue-800': { color: '#FFFFFF !important' },
        '.text-blue-900': { color: '#FFFFFF !important' },
        '.text-red-50': { color: '#FFFFFF !important' },
        '.text-red-100': { color: '#FFFFFF !important' },
        '.text-red-200': { color: '#FFFFFF !important' },
        '.text-red-300': { color: '#FFFFFF !important' },
        '.text-red-400': { color: '#FFFFFF !important' },
        '.text-red-500': { color: '#FFFFFF !important' },
        '.text-red-600': { color: '#FFFFFF !important' },
        '.text-red-700': { color: '#FFFFFF !important' },
        '.text-red-800': { color: '#FFFFFF !important' },
        '.text-red-900': { color: '#FFFFFF !important' },
        '.text-yellow-50': { color: '#FFFFFF !important' },
        '.text-yellow-100': { color: '#FFFFFF !important' },
        '.text-yellow-200': { color: '#FFFFFF !important' },
        '.text-yellow-300': { color: '#FFFFFF !important' },
        '.text-yellow-400': { color: '#FFFFFF !important' },
        '.text-yellow-500': { color: '#FFFFFF !important' },
        '.text-yellow-600': { color: '#FFFFFF !important' },
        '.text-yellow-700': { color: '#FFFFFF !important' },
        '.text-yellow-800': { color: '#FFFFFF !important' },
        '.text-yellow-900': { color: '#FFFFFF !important' },
        '.text-orange-50': { color: '#FFFFFF !important' },
        '.text-orange-100': { color: '#FFFFFF !important' },
        '.text-orange-200': { color: '#FFFFFF !important' },
        '.text-orange-300': { color: '#FFFFFF !important' },
        '.text-orange-400': { color: '#FFFFFF !important' },
        '.text-orange-500': { color: '#FFFFFF !important' },
        '.text-orange-600': { color: '#FFFFFF !important' },
        '.text-orange-700': { color: '#FFFFFF !important' },
        '.text-orange-800': { color: '#FFFFFF !important' },
        '.text-orange-900': { color: '#FFFFFF !important' },
        '.text-purple-50': { color: '#FFFFFF !important' },
        '.text-purple-100': { color: '#FFFFFF !important' },
        '.text-purple-200': { color: '#FFFFFF !important' },
        '.text-purple-300': { color: '#FFFFFF !important' },
        '.text-purple-400': { color: '#FFFFFF !important' },
        '.text-purple-500': { color: '#FFFFFF !important' },
        '.text-purple-600': { color: '#FFFFFF !important' },
        '.text-purple-700': { color: '#FFFFFF !important' },
        '.text-purple-800': { color: '#FFFFFF !important' },
        '.text-purple-900': { color: '#FFFFFF !important' },
        '.text-black': { color: '#FFFFFF !important' },
        // Dark mode variants
        '.dark\\:text-gray-50': { color: '#FFFFFF !important' },
        '.dark\\:text-gray-100': { color: '#FFFFFF !important' },
        '.dark\\:text-gray-200': { color: '#FFFFFF !important' },
        '.dark\\:text-gray-300': { color: '#FFFFFF !important' },
        '.dark\\:text-gray-400': { color: '#FFFFFF !important' },
        '.dark\\:text-gray-500': { color: '#FFFFFF !important' },
        '.dark\\:text-gray-600': { color: '#FFFFFF !important' },
        '.dark\\:text-gray-700': { color: '#FFFFFF !important' },
        '.dark\\:text-gray-800': { color: '#FFFFFF !important' },
        '.dark\\:text-gray-900': { color: '#FFFFFF !important' },
        '.dark\\:text-green-400': { color: '#FFFFFF !important' },
        '.dark\\:text-green-500': { color: '#FFFFFF !important' },
        '.dark\\:text-green-600': { color: '#FFFFFF !important' },
        '.dark\\:text-blue-400': { color: '#FFFFFF !important' },
        '.dark\\:text-blue-500': { color: '#FFFFFF !important' },
        '.dark\\:text-blue-600': { color: '#FFFFFF !important' },
      }
      addUtilities(newUtilities, { respectPrefix: false, respectImportant: true })
    }
  ],
} satisfies Config;
