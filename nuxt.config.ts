export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@tresjs/nuxt'],

  build: {
    transpile: ['three', 'gsap']
  },

  vite: {
    optimizeDeps: {
      include: [
        'three',
        'three/addons/**/*',
        'gsap',
        'gsap/ScrollTrigger'
      ]
    },
    ssr: {
      noExternal: ['three', 'gsap']
    }
  }
})