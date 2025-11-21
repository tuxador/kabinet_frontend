<!-- src/components/AppBar.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import NewPatientModal from './NewPatientModal.vue'
import NewAppointmentModal from './NewAppointmentModal.vue'

const router = useRouter()
const authStore = useAuthStore()

const showPatientModal = ref(false)
const showAppointmentModal = ref(false)
const showSidebar = ref(false)

const goHome = () => router.push('/')
const goToPatients = () => {
  router.push('/patients')
  showSidebar.value = false
}
const goToAppointments = () => {
  router.push('/appointments')
  showSidebar.value = false
}
const goToProfile = () => {
  router.push('/profile')
  showSidebar.value = false
}
const logout = () => {
  authStore.logout()
  router.push('/login')
  showSidebar.value = false
}

const toggleSidebar = () => (showSidebar.value = !showSidebar.value)
const closeSidebar = () => (showSidebar.value = false)
</script>

<template>
  <nav class="bg-gradient-to-r from-cyan-500 to-teal-600 text-white shadow-xl sticky top-0 z-40">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">

        <!-- LEFT: Hamburger + Logo -->
        <div class="flex items-center space-x-4">
          <!-- Hamburger (only when logged in) -->
          <button
            v-if="authStore.isLoggedIn"
            @click="toggleSidebar"
            class="p-2 rounded-lg hover:bg-white/20 transition lg:hidden"
          >
            <Icon icon="mdi:menu" class="w-7 h-7" />
          </button>

          <!-- Always visible hamburger for large screens too (optional elegance) -->
          <button
            @click="toggleSidebar"
            class="hidden lg:block p-2 rounded-lg hover:bg-white/20 transition"
          >
            <Icon icon="mdi:menu" class="w-6 h-6" />
          </button>

          <!-- Title -->
          <button @click="goHome" class="text-2xl font-bold hover:opacity-80 transition">
            Kabinet
          </button>
        </div>

        <!-- RIGHT: User Profile / Login -->
        <div class="flex items-center space-x-6">
          <div v-if="!authStore.isLoggedIn">
            <button @click="router.push('/login')" class="hover:bg-white/20 px-4 py-2 rounded-md transition font-medium">
              Se connecter
            </button>
          </div>

          <div v-else class="flex items-center space-x-3">
            <div class="hidden sm:flex items-center space-x-2 cursor-pointer hover:bg-white/20 px-3 py-1.5 rounded-lg transition"
                 @click="goToProfile">
              <Icon icon="mdi:account-circle" class="w-8 h-8" />
              <span class="font-medium">{{ authStore.user?.full_name || authStore.user?.username }}</span>
            </div>

            <!-- Mobile-only hamburger (fallback if left one hidden) -->
            <button @click="toggleSidebar" class="lg:hidden p-2 hover:bg-white/20 rounded-lg transition">
              <Icon icon="mdi:menu" class="w-7 h-7" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </nav>

  <!-- Elegant Sidebar Overlay -->
  <Teleport to="body">
    <transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition ease-in duration-150"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="showSidebar"
        class="fixed inset-0 z-50 flex"
        @click.self="closeSidebar"
      >
        <!-- Sidebar Panel -->
        <transition
          enter-active-class="transition ease-out duration-300"
          enter-from-class="-translate-x-full"
          enter-to-class="translate-x-0"
          leave-active-class="transition ease-in duration-300"
          leave-from-class="translate-x-0"
          leave-to-class="-translate-x-full"
        >
          <div class="w-72 bg-white shadow-2xl h-full overflow-y-auto">
            <div class="p-6 border-b border-gray-200">
              <div class="flex items-center space-x-4">
                <Icon icon="mdi:account-circle" class="w-14 h-14 text-cyan-600" />
                <div>
                  <p class="font-bold text-xl text-gray-900">{{ authStore.user?.full_name || 'Docteur' }}</p>
                  <p class="text-sm text-gray-500">@{{ authStore.user?.username }}</p>
                </div>
              </div>
            </div>

            <nav class="p-4 space-y-1">
              <button @click="goToPatients" class="w-full text-left px-5 py-3.5 text-gray-700 hover:bg-cyan-50 rounded-xl transition flex items-center space-x-4 rounded-lg">
                <Icon icon="mdi:account-group" class="w-6 h-6 text-cyan-600" />
                <span class="font-medium">Patients</span>
              </button>
              <button @click="goToAppointments" class="w-full text-left px-5 py-3.5 text-gray-700 hover:bg-cyan-50 rounded-xl transition flex items-center space-x-4 rounded-lg">
                <Icon icon="mdi:calendar-clock" class="w-6 h-6 text-cyan-600" />
                <span class="font-medium">Rendez-vous</span>
              </button>
              <button @click="showPatientModal = true; closeSidebar()" class="w-full text-left px-5 py-3.5 text-gray-700 hover:bg-cyan-50 rounded-xl transition flex items-center space-x-4 rounded-lg">
                <Icon icon="mdi:account-plus" class="w-6 h-6 text-cyan-600" />
                <span class="font-medium">Nouveau patient</span>
              </button>
              <button @click="showAppointmentModal = true; closeSidebar()" class="w-full text-left px-5 py-3.5 text-gray-700 hover:bg-cyan-50 rounded-xl transition flex items-center space-x-4 rounded-lg">
                <Icon icon="mdi:calendar-plus" class="w-6 h-6 text-cyan-600" />
                <span class="font-medium">Nouveau RDV</span>
              </button>

              <hr class="my-6 border-gray-200">

              <button @click="logout" class="w-full text-left px-5 py-3.5 text-red-600 hover:bg-red-50 rounded-xl transition flex items-center space-x-4 rounded-lg">
                <Icon icon="mdi:logout" class="w-6 h-6" />
                <span class="font-medium">Déconnexion</span>
              </button>
            </nav>
          </div>
        </transition>

        <!-- Backdrop -->
        <div class="flex-1 bg-black/30" @click="closeSidebar"></div>
      </div>
    </transition>
  </Teleport>

  <NewPatientModal :visible="showPatientModal" @close="showPatientModal = false" @added="showPatientModal = false" />
  <NewAppointmentModal :visible="showAppointmentModal" @close="showAppointmentModal = false" />
</template>
