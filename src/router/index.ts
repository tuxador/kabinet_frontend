// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// === Vues (components ou pages) ===
import LoginView from '@/views/LoginView.vue'
import PatientsView from '@/views/PatientsView.vue'
import PatientDetail from '@/views/PatientDetail.vue'
import AppointmentsView from '@/views/AppointmentsView.vue'
import ProfileView from '@/views/ProfileView.vue'
import DashboardView from '@/views/DashboardView.vue' // optionnel

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Dashboard',
      component: DashboardView,
      meta: { requiresAuth: true }
    },
    {
      path: '/login',
      name: 'Login',
      component: LoginView
    },
    {
      path: '/patients',
      name: 'Patients',
      component: PatientsView,
      meta: { requiresAuth: true }
    },
    {
      path: '/patient/:id',
      name: 'PatientDetail',           // ← CE NAME EST CRUCIAL !
      component: PatientDetail,
      props: true,
      meta: { requiresAuth: true }
    },
    {
      path: '/appointments',
      name: 'Appointments',
      component: AppointmentsView,
      meta: { requiresAuth: true }
    },
    {
      path: '/profile',
      name: 'Profile',
      component: ProfileView,
      meta: { requiresAuth: true }
    },

    // 404
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
})

// Garde de navigation
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    return next('/login')
  }

  next()
})

export default router

