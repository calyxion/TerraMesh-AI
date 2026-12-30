/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
slate:{950:'rgb(var(--n-950) / <alpha-value>)',900:'rgb(var(--n-900) / <alpha-value>)',800:'rgb(var(--n-800) / <alpha-value>)',700:'rgb(var(--n-700) / <alpha-value>)',600:'rgb(var(--n-600) / <alpha-value>)',500:'rgb(var(--n-500) / <alpha-value>)',400:'rgb(var(--n-400) / <alpha-value>)',300:'rgb(var(--n-300) / <alpha-value>)',200:'rgb(var(--n-200) / <alpha-value>)',100:'rgb(var(--n-100) / <alpha-value>)',50:'rgb(var(--n-50) / <alpha-value>)'},
gray:{950:'rgb(var(--n-950) / <alpha-value>)',900:'rgb(var(--n-900) / <alpha-value>)',800:'rgb(var(--n-800) / <alpha-value>)',700:'rgb(var(--n-700) / <alpha-value>)',600:'rgb(var(--n-600) / <alpha-value>)',500:'rgb(var(--n-500) / <alpha-value>)',400:'rgb(var(--n-400) / <alpha-value>)',300:'rgb(var(--n-300) / <alpha-value>)',200:'rgb(var(--n-200) / <alpha-value>)',100:'rgb(var(--n-100) / <alpha-value>)',50:'rgb(var(--n-50) / <alpha-value>)'},
zinc:{950:'rgb(var(--n-950) / <alpha-value>)',900:'rgb(var(--n-900) / <alpha-value>)',800:'rgb(var(--n-800) / <alpha-value>)',700:'rgb(var(--n-700) / <alpha-value>)',600:'rgb(var(--n-600) / <alpha-value>)',500:'rgb(var(--n-500) / <alpha-value>)',400:'rgb(var(--n-400) / <alpha-value>)',300:'rgb(var(--n-300) / <alpha-value>)',200:'rgb(var(--n-200) / <alpha-value>)',100:'rgb(var(--n-100) / <alpha-value>)',50:'rgb(var(--n-50) / <alpha-value>)'},
cyan:{950:'rgb(var(--cu-950) / <alpha-value>)',900:'rgb(var(--cu-900) / <alpha-value>)',800:'rgb(var(--cu-800) / <alpha-value>)',700:'rgb(var(--cu-700) / <alpha-value>)',600:'rgb(var(--cu-600) / <alpha-value>)',500:'rgb(var(--cu-500) / <alpha-value>)',400:'rgb(var(--cu-400) / <alpha-value>)',300:'rgb(var(--cu-300) / <alpha-value>)',200:'rgb(var(--cu-200) / <alpha-value>)',100:'rgb(var(--cu-100) / <alpha-value>)',50:'rgb(var(--cu-50) / <alpha-value>)'},
sky:{950:'rgb(var(--cu-950) / <alpha-value>)',900:'rgb(var(--cu-900) / <alpha-value>)',800:'rgb(var(--cu-800) / <alpha-value>)',700:'rgb(var(--cu-700) / <alpha-value>)',600:'rgb(var(--cu-600) / <alpha-value>)',500:'rgb(var(--cu-500) / <alpha-value>)',400:'rgb(var(--cu-400) / <alpha-value>)',300:'rgb(var(--cu-300) / <alpha-value>)',200:'rgb(var(--cu-200) / <alpha-value>)',100:'rgb(var(--cu-100) / <alpha-value>)',50:'rgb(var(--cu-50) / <alpha-value>)'},
blue:{950:'rgb(var(--cu-950) / <alpha-value>)',900:'rgb(var(--cu-900) / <alpha-value>)',800:'rgb(var(--cu-800) / <alpha-value>)',700:'rgb(var(--cu-700) / <alpha-value>)',600:'rgb(var(--cu-600) / <alpha-value>)',500:'rgb(var(--cu-500) / <alpha-value>)',400:'rgb(var(--cu-400) / <alpha-value>)',300:'rgb(var(--cu-300) / <alpha-value>)',200:'rgb(var(--cu-200) / <alpha-value>)',100:'rgb(var(--cu-100) / <alpha-value>)',50:'rgb(var(--cu-50) / <alpha-value>)'},
indigo:{950:'rgb(var(--cu-950) / <alpha-value>)',900:'rgb(var(--cu-900) / <alpha-value>)',800:'rgb(var(--cu-800) / <alpha-value>)',700:'rgb(var(--cu-700) / <alpha-value>)',600:'rgb(var(--cu-600) / <alpha-value>)',500:'rgb(var(--cu-500) / <alpha-value>)',400:'rgb(var(--cu-400) / <alpha-value>)',300:'rgb(var(--cu-300) / <alpha-value>)',200:'rgb(var(--cu-200) / <alpha-value>)',100:'rgb(var(--cu-100) / <alpha-value>)',50:'rgb(var(--cu-50) / <alpha-value>)'},
purple:{950:'rgb(var(--cu-950) / <alpha-value>)',900:'rgb(var(--cu-900) / <alpha-value>)',800:'rgb(var(--cu-800) / <alpha-value>)',700:'rgb(var(--cu-700) / <alpha-value>)',600:'rgb(var(--cu-600) / <alpha-value>)',500:'rgb(var(--cu-500) / <alpha-value>)',400:'rgb(var(--cu-400) / <alpha-value>)',300:'rgb(var(--cu-300) / <alpha-value>)',200:'rgb(var(--cu-200) / <alpha-value>)',100:'rgb(var(--cu-100) / <alpha-value>)',50:'rgb(var(--cu-50) / <alpha-value>)'},
red:{950:'rgb(var(--rd-950) / <alpha-value>)',900:'rgb(var(--rd-900) / <alpha-value>)',800:'rgb(var(--rd-800) / <alpha-value>)',700:'rgb(var(--rd-700) / <alpha-value>)',600:'rgb(var(--rd-600) / <alpha-value>)',500:'rgb(var(--rd-500) / <alpha-value>)',400:'rgb(var(--rd-400) / <alpha-value>)',300:'rgb(var(--rd-300) / <alpha-value>)',200:'rgb(var(--rd-200) / <alpha-value>)',100:'rgb(var(--rd-100) / <alpha-value>)',50:'rgb(var(--rd-50) / <alpha-value>)'},
rose:{950:'rgb(var(--rd-950) / <alpha-value>)',900:'rgb(var(--rd-900) / <alpha-value>)',800:'rgb(var(--rd-800) / <alpha-value>)',700:'rgb(var(--rd-700) / <alpha-value>)',600:'rgb(var(--rd-600) / <alpha-value>)',500:'rgb(var(--rd-500) / <alpha-value>)',400:'rgb(var(--rd-400) / <alpha-value>)',300:'rgb(var(--rd-300) / <alpha-value>)',200:'rgb(var(--rd-200) / <alpha-value>)',100:'rgb(var(--rd-100) / <alpha-value>)',50:'rgb(var(--rd-50) / <alpha-value>)'},
amber:{950:'rgb(var(--am-950) / <alpha-value>)',900:'rgb(var(--am-900) / <alpha-value>)',800:'rgb(var(--am-800) / <alpha-value>)',700:'rgb(var(--am-700) / <alpha-value>)',600:'rgb(var(--am-600) / <alpha-value>)',500:'rgb(var(--am-500) / <alpha-value>)',400:'rgb(var(--am-400) / <alpha-value>)',300:'rgb(var(--am-300) / <alpha-value>)',200:'rgb(var(--am-200) / <alpha-value>)',100:'rgb(var(--am-100) / <alpha-value>)',50:'rgb(var(--am-50) / <alpha-value>)'},
orange:{950:'rgb(var(--am-950) / <alpha-value>)',900:'rgb(var(--am-900) / <alpha-value>)',800:'rgb(var(--am-800) / <alpha-value>)',700:'rgb(var(--am-700) / <alpha-value>)',600:'rgb(var(--am-600) / <alpha-value>)',500:'rgb(var(--am-500) / <alpha-value>)',400:'rgb(var(--am-400) / <alpha-value>)',300:'rgb(var(--am-300) / <alpha-value>)',200:'rgb(var(--am-200) / <alpha-value>)',100:'rgb(var(--am-100) / <alpha-value>)',50:'rgb(var(--am-50) / <alpha-value>)'},
yellow:{950:'rgb(var(--am-950) / <alpha-value>)',900:'rgb(var(--am-900) / <alpha-value>)',800:'rgb(var(--am-800) / <alpha-value>)',700:'rgb(var(--am-700) / <alpha-value>)',600:'rgb(var(--am-600) / <alpha-value>)',500:'rgb(var(--am-500) / <alpha-value>)',400:'rgb(var(--am-400) / <alpha-value>)',300:'rgb(var(--am-300) / <alpha-value>)',200:'rgb(var(--am-200) / <alpha-value>)',100:'rgb(var(--am-100) / <alpha-value>)',50:'rgb(var(--am-50) / <alpha-value>)'},
emerald:{950:'rgb(var(--gr-950) / <alpha-value>)',900:'rgb(var(--gr-900) / <alpha-value>)',800:'rgb(var(--gr-800) / <alpha-value>)',700:'rgb(var(--gr-700) / <alpha-value>)',600:'rgb(var(--gr-600) / <alpha-value>)',500:'rgb(var(--gr-500) / <alpha-value>)',400:'rgb(var(--gr-400) / <alpha-value>)',300:'rgb(var(--gr-300) / <alpha-value>)',200:'rgb(var(--gr-200) / <alpha-value>)',100:'rgb(var(--gr-100) / <alpha-value>)',50:'rgb(var(--gr-50) / <alpha-value>)'},
green:{950:'rgb(var(--gr-950) / <alpha-value>)',900:'rgb(var(--gr-900) / <alpha-value>)',800:'rgb(var(--gr-800) / <alpha-value>)',700:'rgb(var(--gr-700) / <alpha-value>)',600:'rgb(var(--gr-600) / <alpha-value>)',500:'rgb(var(--gr-500) / <alpha-value>)',400:'rgb(var(--gr-400) / <alpha-value>)',300:'rgb(var(--gr-300) / <alpha-value>)',200:'rgb(var(--gr-200) / <alpha-value>)',100:'rgb(var(--gr-100) / <alpha-value>)',50:'rgb(var(--gr-50) / <alpha-value>)'},
white:'rgb(var(--n-100) / <alpha-value>)',
mine:{bg:'rgb(var(--n-950))',sec:'rgb(var(--n-900))',panel:'rgb(var(--n-900))',elevated:'rgb(var(--n-800))',border:'rgb(var(--n-700))',borderSubtle:'rgb(var(--n-700))',borderBright:'rgb(var(--cu-500))'},
},
      fontFamily: {
        sans: ['Barlow', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Barlow', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Oswald', 'Barlow', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'panel': 'none',
        'panel-hover': 'none',
        'cyan-sm': 'none',
        'amber-sm': 'none',
        'danger-sm': 'none',
      },
      animation: {
        'pulse-fast': 'pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ping-slow': 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite',
        'beacon': 'beacon 1.8s ease-in-out infinite',
        'scanline': 'scanline 8s linear infinite',
      },
      keyframes: {
        beacon: {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.4)', opacity: '0.4' },
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(1000%)' },
        }
      }
    },
  },
  plugins: [],
}
