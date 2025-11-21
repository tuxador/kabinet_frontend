import { createApp } from 'vue'  // Vue core
import { createPinia } from 'pinia'  // State management
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { createRouter, createWebHistory } from 'vue-router'  // Client-side routing
import { Icon } from '@iconify/vue'  // Icon component for MDI icons
import axios from 'axios'  // HTTP client for API calls
import { useAuthStore } from './stores/auth'  // Fixed: Import the auth store for guard
// main.ts — after app.mount('#app')
import { usePatientStore } from '@/stores/patient'
import { useAppointmentStore } from '@/stores/appointment'
import App from './App.vue'  // Root component
import './style.css'  // Global styles (Tailwind, etc.)

// ...

// Views (pages)
import AppointmentsList from './views/AppointmentsList.vue'  // Default dashboard (/)
import Dashboard from './views/Dashboard.vue'  // Default dashboard (/)
import PatientList from './views/PatientList.vue'  // /patients
import PatientDetail from './views/PatientDetail.vue'  // /patient/:id
import Login from './views/Login.vue'  // /login
import UserProfile from './views/UserProfile.vue'  // /profile

// Router configuration
const router = createRouter({
  history: createWebHistory(),  // Use HTML5 history mode
  routes: [
    { path: '/appointments', name: 'Appointments', component: AppointmentsList },  // Default route
    { path: '/', name: 'Dashboard', component: Dashboard },  // Default route
    { path: '/patients', name: 'Patients', component: PatientList },
    { path: '/patient/:id', name: 'PatientDetail', component: PatientDetail },  // Dynamic ID
    { path: '/login', name: 'Login', component: Login },
    { path: '/profile', name: 'Profile', component: UserProfile },
    { path: '/:pathMatch(.*)*', redirect: '/' }  // Catch-all redirect to home
  ]
})

// Axios global setup for API calls
// Base URL points to your FastAPI backend
axios.defaults.baseURL = 'http://localhost:8000'
// Request interceptor: Add JWT token to headers if available
// axios.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem('access_token')
//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`
//     }
//     return config
//   },
//   (error) => Promise.reject(error)
// )

// // Response interceptor: Handle 401 (unauthorized) by logging out and redirecting
// axios.interceptors.response.use(
//   (response) => response,
//   (error) => {
//     if (error.response?.status === 401) {
//       localStorage.removeItem('access_token')
//       localStorage.removeItem('authUser')
//       router.push('/login')
//     }
//     return Promise.reject(error)
//   }
// )



// Create and mount the app
const app = createApp(App)

// Install plugins
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)  // Add this line
app.use(pinia)  // Use the enhanced Pinia



app.use(router)  // Routing

// Global components
app.component('Icon', Icon)  // MDI icons everywhere

// Mount to DOM
app.mount('#app')

const authStore = useAuthStore()
authStore.loadFromStorage()  // ← THIS LINE WAS MISSING!

// Add Axios request interceptor for auth token
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)
axios.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      // Try refresh token (if you have one) or redirect to login
      localStorage.removeItem('access_token')
      localStorage.removeItem('authUser')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// // Router guard: Protect routes (patients, patient detail) - redirect to login if not authenticated
// router.beforeEach(async (to, from, next) => {
//   try {
//     // const authStore = useAuthStore()
//     authStore.loadFromStorage()
//     if (to.path.includes('/patient') || to.path === '/patients') {
//       if (to.path !== '/login' && !authStore.isLoggedIn) {
//         return next('/login')
//       }
//     }
//   } catch (error) {
//     console.warn('Auth guard error:', error)
//   }
//   next()
// })

// router.beforeEach(async (to, from, next) => {
//   const authStore = useAuthStore()
//   authStore.loadFromStorage()  // No await needed (sync), but ensure state is loaded
//   if (to.path.includes('/patient') || to.path === '/patients') {
//     if (to.path !== '/login' && !authStore.isLoggedIn) {
//       next('/login')
//     } else {
//       next()
//     }
//   } else {
//     next()
//   }
// })

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  authStore.loadFromStorage()  // Sync, but await if you make it async
  if (to.path.includes('/patient') || to.path === '/patients') {
    if (to.path !== '/login' && !authStore.isLoggedIn) {
      next('/login')
    } else {
      next()
    }
  } else {
    next()
  }
})


// Pre-load data so names always show
const patientStore = usePatientStore()
const appointmentStore = useAppointmentStore()

await Promise.all([
  patientStore.loadPatients(1, 100),  // Load first 100 patients
  appointmentStore.loadAppointments()
])
