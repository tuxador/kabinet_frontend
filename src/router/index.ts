import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// === Corrected Imports based on your project structure ===
import Login from '@/views/Login.vue'
import Dashboard from '@/views/Dashboard.vue'
import PatientList from '@/views/PatientList.vue'
import PatientDetail from '@/views/PatientDetail.vue'
import AppointmentsList from '@/views/AppointmentsList.vue'
import UserProfile from '@/views/UserProfile.vue'
import CalendarView from '@/views/CalendarView.vue' // <--- The new view

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Dashboard',
      component: Dashboard,
      meta: { requiresAuth: true, title: 'Dashboard' }
    },
    {
      path: '/login',
      name: 'Login',
      component: Login,
      meta: { title: 'Login' }
    },
    {
      path: '/patients',
      name: 'Patients',
      component: PatientList,
      meta: { requiresAuth: true, title: 'Patients List' }
    },
    {
      path: '/patient/:id',
      name: 'PatientDetail',
      component: PatientDetail,
      props: true,
      meta: { requiresAuth: true, title: 'Patient Details' }
    },
    {
      path: '/appointments',
      name: 'Appointments',
      component: AppointmentsList,
      meta: { requiresAuth: true, title: 'Appointments' }
    },
    {
      path: '/calendar',
      name: 'Calendar',
      component: CalendarView,
      meta: { requiresAuth: true, title: 'Calendrier' } // <--- The Calendar Route
    },
    {
      path: '/profile',
      name: 'Profile',
      component: UserProfile,
      meta: { requiresAuth: true, title: 'User Profile' }
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ]
})

// Authentication Guard
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  // Ensure store is loaded (if using persistence)
  // authStore.loadFromStorage()

  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    return next('/login')
  }
  next()
})

// Global Title Handler
router.afterEach((to) => {
  const defaultTitle = 'Kabinet'
  if (to.meta.title) {
    document.title = `${to.meta.title} | ${defaultTitle}`
  } else {
    document.title = defaultTitle
  }
})

export default router
