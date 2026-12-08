import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import { reveal, parallax } from './directives'

createApp(App)
  .directive('reveal', reveal)
  .directive('parallax', parallax)
  .mount('#app')
