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
  <nav class="bg-gradient-to-r from-cyan-500 to-teal-800 text-white shadow-lg sticky top-0 z-30">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between h-16">
        <!-- Logo / Title -->
        <div class="flex items-center">
          <button @click="goHome" class="text-2xl font-bold hover:opacity-80 transition">
            Kabinet
          </button>
        </div>

        <!-- Right side: User or Login -->
        <div class="flex items-center space-x-6">
          <div v-if="!authStore.isLoggedIn">
            <button @click="router.push('/login')" class="hover:bg-white/20 px-4 py-2 rounded-md transition">
              Login
            </button>
          </div>

          <div v-else class="flex items-center space-x-4">
            <!-- User name + icon -->
            <div class="flex items-center space-x-2 cursor-pointer hover:bg-white/20 px-3 py-1 rounded-md transition"
                 @click="goToProfile">
              <Icon icon="mdi:account-circle" class="w-8 h-8" />
              <span class="font-medium">{{ authStore.user?.full_name || authStore.user?.username || 'User' }}</span>
            </div>

            <!-- Hamburger menu -->
            <button @click="toggleSidebar" class="p-2 hover:bg-white/20 rounded-md transition">
              <Icon icon="mdi:menu" class="w-7 h-7" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </nav>

  <!-- Sidebar Menu -->
  <Teleport to="body">
    <div v-if="showSidebar" class="fixed inset-0 z-50 flex" @click.self="closeSidebar">
      <div class="w-64 bg-white shadow-2xl">
        <div class="p-5 border-b">
          <div class="flex items-center space-x-3">
            <Icon icon="mdi:account-circle" class="w-10 h-10 text-cyan-600" />
            <div>
              <p class="font-semibold text-gray-900">{{ authStore.user?.full_name || 'Doctor' }}</p>
              <p class="text-sm text-gray-500">@{{ authStore.user?.username }}</p>
            </div>
          </div>
        </div>
        <nav class="p-4 space-y-2">
          <button @click="goToPatients" class="w-full text-left px-4 py-3 text-gray-700 hover:bg-cyan-50 rounded-lg transition flex items-center space-x-3">
            <Icon icon="mdi:account-group" class="w-5 h-5" />
            <span>Patients</span>
          </button>
          <button @click="goToAppointments" class="w-full text-left px-4 py-3 text-gray-700 hover:bg-cyan-50 rounded-lg transition flex items-center space-x-3">
            <Icon icon="mdi:calendar-clock" class="w-5 h-5" />
            <span>Appointments</span>
          </button>
          <button @click="showPatientModal = true; closeSidebar()" class="w-full text-left px-4 py-3 text-gray-700 hover:bg-cyan-50 rounded-lg transition flex items-center space-x-3">
            <Icon icon="mdi:account-plus" class="w-5 h-5" />
            <span>New Patient</span>
          </button>
          <button @click="showAppointmentModal = true; closeSidebar()" class="w-full text-left px-4 py-3 text-gray-700 hover:bg-cyan-50 rounded-lg transition flex items-center space-x-3">
            <Icon icon="mdi:calendar-plus" class="w-5 h-5" />
            <span>New Appointment</span>
          </button>
          <hr class="my-4 border-gray-200">
          <button @click="logout" class="w-full text-left px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition flex items-center space-x-3">
            <Icon icon="mdi:logout" class="w-5 h-5" />
            <span>Logout</span>
          </button>
        </nav>
      </div>
      <div class="flex-1" @click="closeSidebar"></div>
    </div>
  </Teleport>

  <NewPatientModal :visible="showPatientModal" @close="showPatientModal = false" @added="showPatientModal = false" />
  <NewAppointmentModal :visible="showAppointmentModal" @close="showAppointmentModal = false" />
</template>
