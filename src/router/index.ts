import { createRouter, createWebHashHistory } from 'vue-router'
import pageRouter from './page'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [...pageRouter],
})

export default router
