import { defineConfig } from 'vite'

const fiches = ['couronne-de-lune', 'change-blindspot', 'codetrace', 'bureau-sup', 'cerveau']
export default defineConfig({ build: { rolldownOptions: { input: ['index.html', ...fiches.map(f => `projets/${f}/index.html`)] } } })
