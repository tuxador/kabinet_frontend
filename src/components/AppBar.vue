<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import NewPatientModal from './NewPatientModal.vue'
import NewAppointmentModal from './NewAppointmentModal.vue'

const router = useRouter()
const authStore = useAuthStore()

const showPatientModal = ref(false)
const showAppointmentModal = ref(false)
const showSidebar = ref(false)

const login = () => router.push('/login')
const goToProfile = () => {
  router.push('/profile')
  showSidebar.value = false
}
const logout = () => {
  authStore.logout()
  router.push('/login')
  showSidebar.value = false
}

const toggleSidebar = () => {
  showSidebar.value = !showSidebar.value
}

const closeSidebar = () => {
  showSidebar.value = false
}

const handleKeydown = (event) => {
  if (event.key === 'Escape') closeSidebar()
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onUnmounted(() => document.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <nav class="bg-gradient-to-r from-cyan-500 to-teal-800 text-white shadow-lg">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between h-16">
        <div class="flex items-center">
          <h1 class="text-xl font-bold">Kabinet</h1>
        </div>
        <div class="flex items-center space-x-4">
          <div v-if="!authStore.isLoggedIn">
            <button
              @click="login"
              class="px-4 py-2 rounded-md text-sm font-medium hover:bg-cyan-400 transition-colors"
            >
              Login
            </button>
          </div>
          <div v-else class="flex items-center space-x-2">
            <button
              @click="goToProfile"
              class="flex items-center p-1 rounded-full hover:bg-cyan-400 transition-colors"
            >
              <Icon icon="mdi:account-circle" class="w-6 h-6" />
            </button>
            <button
              @click="toggleSidebar"
              class="px-4 py-2 rounded-md text-sm font-medium hover:bg-cyan-400 transition-colors"
            >
              <Icon icon="mdi:menu" class="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </nav>

  <!-- Sidebar (unchanged) -->
  <div v-if="showSidebar" class="fixed inset-0 z-40 flex">
    <div class="relative w-64 bg-white shadow-lg">
      <div class="p-4">
        <h2 class="text-lg font-semibold text-gray-900 mb-4">Menu</h2>
        <nav class="space-y-2">
          <button
            @click="goToProfile"
            class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
          >
            Profile
          </button>
          <button
            @click="showPatientModal = true; closeSidebar"
            class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
          >
            New Patient
          </button>
          <button
            @click="showAppointmentModal = true; closeSidebar"
            class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
          >
            New Appointment
          </button>
          <button
            @click="logout"
            class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
          >
            Logout
          </button>
        </nav>
      </div>
    </div>
    <div class="flex-1" @click="closeSidebar"></div>
  </div>

  <NewPatientModal v-if="showPatientModal" :visible="showPatientModal" @close="showPatientModal = false" />
  <NewAppointmentModal v-if="showAppointmentModal" :visible="showAppointmentModal" @close="showAppointmentModal = false" />
</template>
