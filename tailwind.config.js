/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        hebrew: [
          '"SF Pro Rounded"',
          '"Arial Rounded MT Bold"',
          'ui-rounded',
          '"Rubik"',
          '"Varela Round"',
          '"Heebo"',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Arial',
          'sans-serif',
        ],
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        monsterBreathe: {
          '0%, 100%': { transform: 'scale(1, 1) translateY(0px)' },
          '50%': { transform: 'scale(1.025, 0.975) translateY(3px)' },
        },
        monsterChew: {
          '0%, 100%': { transform: 'scale(1, 1) translateY(0px)' },
          '25%': { transform: 'scale(1.07, 0.93) translateY(-10px)' },
          '50%': { transform: 'scale(0.96, 1.05) translateY(-18px)' },
          '75%': { transform: 'scale(1.05, 0.96) translateY(-6px)' },
        },
        monsterShake: {
          '0%, 100%': { transform: 'translateX(0) rotate(0deg)' },
          '20%': { transform: 'translateX(-10px) rotate(-4deg)' },
          '40%': { transform: 'translateX(10px) rotate(4deg)' },
          '60%': { transform: 'translateX(-7px) rotate(-2.5deg)' },
          '80%': { transform: 'translateX(6px) rotate(2deg)' },
        },
        popIn: {
          '0%': { transform: 'scale(0.5)', opacity: '0' },
          '70%': { transform: 'scale(1.08)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        wiggleSoft: {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '25%': { transform: 'rotate(-5deg)' },
          '75%': { transform: 'rotate(5deg)' },
        },
        soundPulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.85' },
          '50%': { transform: 'scale(1.14)', opacity: '1' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 4s ease-in-out infinite',
        'monster-breathe': 'monsterBreathe 3.2s ease-in-out infinite',
        'monster-chew': 'monsterChew 0.55s ease-in-out infinite',
        'monster-shake': 'monsterShake 0.65s ease-in-out',
        'pop-in': 'popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'wiggle-soft': 'wiggleSoft 0.5s ease-in-out',
        'sound-pulse': 'soundPulse 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
