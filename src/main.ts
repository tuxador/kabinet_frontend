import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { Icon } from '@iconify/vue'
import axios from 'axios'
import App from './App.vue'
import router from './router' // <--- Import the router from src/router/index.ts
import { useAuthStore } from './stores/auth'
import { usePatientStore } from '@/stores/patient'
import { useAppointmentStore } from '@/stores/appointment'

// Toast imports
import Vue3Toastify, { type ToastContainerOptions } from 'vue3-toastify';
import 'vue3-toastify/dist/index.css';

import './style.css'

// Axios Config
axios.defaults.baseURL = 'http://localhost:8000'

// Create App
const app = createApp(App)

// Pinia
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)
app.use(pinia)

// Router
app.use(router) // <--- Use the imported router

// Toast
app.use(Vue3Toastify, {
  autoClose: 4000,
  position: 'bottom-center',
  theme: 'light',
  clearOnUrlChange: false,
} as ToastContainerOptions);

// Icons
app.component('Icon', Icon)

// Mount
app.mount('#app')

// --- Authentication & Interceptors ---

const authStore = useAuthStore()
authStore.loadFromStorage()

axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

axios.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('authUser')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Pre-load data
const patientStore = usePatientStore()
const appointmentStore = useAppointmentStore()

if (authStore.isLoggedIn) {
    Promise.all([
      patientStore.loadPatients(1, 100),
      appointmentStore.loadAppointments()
    ]).catch(console.error)
}


// import { createApp } from 'vue'  // Vue core
// import { createPinia } from 'pinia'  // State management
// import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
// import { createRouter, createWebHistory } from 'vue-router'  // Client-side routing
// import { Icon } from '@iconify/vue'  // Icon component for MDI icons
// import axios from 'axios'  // HTTP client for API calls
// import { useAuthStore } from './stores/auth'  // Fixed: Import the auth store for guard
// // main.ts — after app.mount('#app')
// import { usePatientStore } from '@/stores/patient'
// import { useAppointmentStore } from '@/stores/appointment'
// import App from './App.vue'  // Root component
// import './style.css'  // Global styles (Tailwind, etc.)
// import Vue3Toastify, { type ToastContainerOptions } from 'vue3-toastify';
// import 'vue3-toastify/dist/index.css';
// // ...

// // Views (pages)
// import AppointmentsList from './views/AppointmentsList.vue'  // Default dashboard (/)
// import Dashboard from './views/Dashboard.vue'  // Default dashboard (/)
// import PatientList from './views/PatientList.vue'  // /patients
// import PatientDetail from './views/PatientDetail.vue'  // /patient/:id
// import Login from './views/Login.vue'  // /login
// import UserProfile from './views/UserProfile.vue'  // /profile

// // Router configuration
// const router = createRouter({
//   history: createWebHistory(),  // Use HTML5 history mode
//   routes: [
//     { path: '/appointments', name: 'Appointments', component: AppointmentsList },  // Default route
//     { path: '/', name: 'Dashboard', component: Dashboard },  // Default route
//     { path: '/patients', name: 'Patients', component: PatientList },
//     { path: '/patient/:id', name: 'PatientDetail', component: PatientDetail },  // Dynamic ID
//     { path: '/login', name: 'Login', component: Login },
//     { path: '/profile', name: 'Profile', component: UserProfile },
//     { path: '/:pathMatch(.*)*', redirect: '/' }  // Catch-all redirect to home
//   ]
// })

// // Axios global setup for API calls
// // Base URL points to your FastAPI backend
// axios.defaults.baseURL = 'http://localhost:8000'
// // Request interceptor: Add JWT token to headers if available
// // axios.interceptors.request.use(
// //   (config) => {
// //     const token = localStorage.getItem('access_token')
// //     if (token) {
// //       config.headers.Authorization = `Bearer ${token}`
// //     }
// //     return config
// //   },
// //   (error) => Promise.reject(error)
// // )

// // // Response interceptor: Handle 401 (unauthorized) by logging out and redirecting
// // axios.interceptors.response.use(
// //   (response) => response,
// //   (error) => {
// //     if (error.response?.status === 401) {
// //       localStorage.removeItem('access_token')
// //       localStorage.removeItem('authUser')
// //       router.push('/login')
// //     }
// //     return Promise.reject(error)
// //   }
// // )



// // Create and mount the app
// const app = createApp(App)

// // Install plugins
// const pinia = createPinia()
// pinia.use(piniaPluginPersistedstate)  // Add this line
// app.use(pinia)  // Use the enhanced Pinia



// app.use(router)  // Routing

// // Global components
// app.use(Vue3Toastify, {
//   autoClose: 3000,
//   position: 'top-right',
//   theme: 'colored',
//   clearOnUrlChange: false,
// } as ToastContainerOptions);


// app.component('Icon', Icon)  // MDI icons everywhere

// // Mount to DOM
// app.mount('#app')

// const authStore = useAuthStore()
// authStore.loadFromStorage()  // ← THIS LINE WAS MISSING!

// // Add Axios request interceptor for auth token
// axios.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem('access_token')
//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`
//     }
//     return config
//   },
//   (error) => {
//     return Promise.reject(error)
//   }
// )
// axios.interceptors.response.use(
//   response => response,
//   async error => {
//     if (error.response?.status === 401) {
//       // Try refresh token (if you have one) or redirect to login
//       localStorage.removeItem('access_token')
//       localStorage.removeItem('authUser')
//       window.location.href = '/login'
//     }
//     return Promise.reject(error)
//   }
// )


// router.beforeEach(async (to, from, next) => {
//   const authStore = useAuthStore()
//   authStore.loadFromStorage()  // Sync, but await if you make it async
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


// // Pre-load data so names always show
// const patientStore = usePatientStore()
// const appointmentStore = useAppointmentStore()

// await Promise.all([
//   patientStore.loadPatients(1, 100),  // Load first 100 patients
//   appointmentStore.loadAppointments()
// ])
