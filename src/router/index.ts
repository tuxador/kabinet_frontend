import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// === Vues (components ou pages) ===
import LoginView from '@/views/LoginView.vue'
import PatientsView from '@/views/PatientsView.vue'
import PatientDetail from '@/views/PatientDetail.vue'
import AppointmentsView from '@/views/AppointmentsView.vue'
import ProfileView from '@/views/ProfileView.vue'
import DashboardView from '@/views/DashboardView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Dashboard',
      component: DashboardView,
      meta: { requiresAuth: true, title: 'Dashboard' } // Added Title
    },
    {
      path: '/login',
      name: 'Login',
      component: LoginView,
      meta: { title: 'Login' } // Added Title
    },
    {
      path: '/patients',
      name: 'Patients',
      component: PatientsView,
      meta: { requiresAuth: true, title: 'Patients List' } // Added Title
    },
    {
      path: '/patient/:id',
      name: 'PatientDetail',
      component: PatientDetail,
      props: true,
      // We set a default, but the component will override it dynamically
      meta: { requiresAuth: true, title: 'Patient Details' }
    },
    {
      path: '/appointments',
      name: 'Appointments',
      component: AppointmentsView,
      meta: { requiresAuth: true, title: 'Appointments' } // Added Title
    },
    {
      path: '/profile',
      name: 'Profile',
      component: ProfileView,
      meta: { requiresAuth: true, title: 'User Profile' } // Added Title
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
  if (to.meta.requiresAuth && !authStore.isLoggedIn) {
    return next('/login')
  }
  next()
})

// NEW: Global Title Handler
router.afterEach((to) => {
  const defaultTitle = 'Kabinet'
  if (to.meta.title) {
    document.title = `${to.meta.title} | ${defaultTitle}`
  } else {
    document.title = defaultTitle
  }
})

export default router



// // src/router/index.ts
// import { createRouter, createWebHistory } from 'vue-router'
// import { useAuthStore } from '@/stores/auth'

// // === Vues (components ou pages) ===
// import LoginView from '@/views/LoginView.vue'
// import PatientsView from '@/views/PatientsView.vue'
// import PatientDetail from '@/views/PatientDetail.vue'
// import AppointmentsView from '@/views/AppointmentsView.vue'
// import ProfileView from '@/views/ProfileView.vue'
// import DashboardView from '@/views/DashboardView.vue' // optionnel

// const router = createRouter({
//   history: createWebHistory(import.meta.env.BASE_URL),
//   routes: [
//     {
//       path: '/',
//       name: 'Dashboard',
//       component: DashboardView,
//       meta: { requiresAuth: true }
//     },
//     {
//       path: '/login',
//       name: 'Login',
//       component: LoginView
//     },
//     {
//       path: '/patients',
//       name: 'Patients',
//       component: PatientsView,
//       meta: { requiresAuth: true }
//     },
//     {
//       path: '/patient/:id',
//       name: 'PatientDetail',           // ← CE NAME EST CRUCIAL !
//       component: PatientDetail,
//       props: true,
//       meta: { requiresAuth: true }
//     },
//     {
//       path: '/appointments',
//       name: 'Appointments',
//       component: AppointmentsView,
//       meta: { requiresAuth: true }
//     },
//     {
//       path: '/profile',
//       name: 'Profile',
//       component: ProfileView,
//       meta: { requiresAuth: true }
//     },

//     // 404
//     {
//       path: '/:pathMatch(.*)*',
//       redirect: '/'
//     }
//   ]
// })

// // Garde de navigation
// router.beforeEach((to, from, next) => {
//   const authStore = useAuthStore()

//   if (to.meta.requiresAuth && !authStore.isLoggedIn) {
//     return next('/login')
//   }

//   next()
// })

// export default router

