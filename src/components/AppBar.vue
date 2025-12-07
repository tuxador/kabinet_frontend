<!-- src/components/AppBar.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { usePatientStore } from '../stores/patient'
import { useAuthStore } from '../stores/auth'
import NewPatientModal from './NewPatientModal.vue'
import NewAppointmentModal from './NewAppointmentModal.vue'
import { Icon } from '@iconify/vue'

const router = useRouter()
const authStore = useAuthStore()
const patientStore = usePatientStore()

const showPatientModal = ref(false)
const showAppointmentModal = ref(false)
const showSidebar = ref(false)

// === Recherche globale ===
const searchQuery = ref('')
const searchResults = ref<any[]>([])
const showDropdown = ref(false)

let timeout: any

watch(searchQuery, (query) => {
  const q = query.trim()
  if (!q) {
    searchResults.value = []
    showDropdown.value = false
    return
  }

  clearTimeout(timeout)
  timeout = setTimeout(async () => {
    try {
      await patientStore.loadPatients(1, 15, 'last_name', 'asc', q)
      searchResults.value = patientStore.patients
      showDropdown.value = true
    } catch (err) {
      console.error('Search error:', err)
    }
  }, 300)
})



const goToPatient = (id: string) => {
  showDropdown.value = false
  searchQuery.value = ''
  searchResults.value = []

  router.push({
    name: 'PatientDetail',    // ← maintenant ça marche à 100%
    params: { id }
  })
}

const highlightMatch = (text: string, query: string) => {
  if (!query || !text) return text
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  try {
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
    return escaped.replace(regex, '<span class="font-bold text-cyan-700">$1</span>')
  } catch {
    return escaped
  }
}


// Sidebar
const toggleSidebar = () => (showSidebar.value = !showSidebar.value)
const closeSidebar = () => (showSidebar.value = false)

const goToPatients = () => { router.push('/patients'); closeSidebar() }
const goToAppointments = () => { router.push('/appointments'); closeSidebar() }
const goToCalendar = () => { router.push('/calendar'); closeSidebar() }
const logout = () => {
  authStore.logout()
  router.push('/login')
}
</script>

<template>
  <nav class="bg-gradient-to-r from-cyan-500 to-teal-600 text-white shadow-xl sticky top-0 z-50">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">

        <!-- LEFT: Logo + Menu -->
        <div class="flex items-center space-x-4">
          <button @click="toggleSidebar" class="p-2 rounded-lg hover:bg-white/20 transition">
            <Icon icon="mdi:menu" class="w-7 h-7" />
          </button>
          <button @click="router.push('/')" class="text-2xl font-bold hover:opacity-80 transition">
            Kabinet
          </button>
        </div>


<!-- CENTER: Recherche globale ultra-minimaliste -->

<!-- CENTER: Recherche globale ultra-minimaliste -->
<div v-if="authStore.isLoggedIn" class="hidden md:block relative flex-1 max-w-xl mx-8">
  <div class="relative group">
    <!-- Champ de recherche -->

  <input
    v-model="searchQuery"
    type="text"
    placeholder=" "
    class="w-full pl-5 pr-12 py-3.5 bg-white/10 backdrop-blur-md rounded-xl text-white placeholder-transparent focus:outline-none transition-all duration-300"
    />


    <!-- Icône loupe à droite (au hover) -->
    <div class="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
      <Icon icon="mdi:magnify" class="w-6 h-6 text-white/70" />
    </div>

    <!-- Bordure blanche au hover/focus -->
    <div class="absolute inset-0 rounded-xl border-2 border-transparent peer-focus:border-white/50 group-hover:border-white/30 transition-all duration-300 pointer-events-none"></div>
  </div>

  <!-- Dropdown résultats -->
  <div
    v-if="showDropdown && searchResults.length"
    class="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border border-gray-200 overflow-hidden z-50 max-h-96 overflow-y-auto"
  >
    <div
      v-for="patient in searchResults"
      :key="patient.id"
      @click="goToPatient(patient.id)"
      class="px-4 py-3 hover:bg-cyan-50 cursor-pointer border-b border-gray-100 last:border-0 transition-colors"
    >
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-cyan-100 flex items-center justify-center text-cyan-700 font-bold text-sm border border-cyan-200">
            {{ patient.first_name[0] }}{{ patient.last_name[0] }}
          </div>
          <div>
            <p
              class="font-semibold text-gray-900"
              v-html="highlightMatch(`${patient.first_name} ${patient.last_name}`, searchQuery)"
            ></p>
            <p class="text-xs text-gray-500">
              <span v-if="patient.birth">
                Né le {{ new Date(patient.birth).toLocaleDateString('fr-FR') }}
              </span>
              <span v-if="patient.phone1"> • {{ patient.phone1 }}</span>
              <span v-if="patient.tags?.length" class="ml-2">
                <span
                  v-for="tag in patient.tags.slice(0, 3)"
                  :key="tag.id"
                  class="inline-block bg-indigo-100 text-indigo-700 text-xs px-2 py-0.5 rounded-full mr-1"
                >
                  #{{ tag.tag }}
                </span>
              </span>
            </p>
          </div>
        </div>
        <Icon icon="mdi:chevron-right" class="w-5 h-5 text-gray-400" />
      </div>
    </div>
    <div class="px-4 py-3 text-center text-sm text-gray-500 bg-gray-50 border-t">
      {{ searchResults.length }} patient{{ searchResults.length > 1 ? 's' : '' }}
    </div>
  </div>
</div>



        <!-- RIGHT: Profil -->
        <div class="flex items-center space-x-4">
          <div class="hidden sm:flex items-center gap-2 cursor-pointer hover:bg-white/20 px-3 py-1.5 rounded-lg transition"
               @click="router.push('/profile')">
            <Icon icon="mdi:account-circle" class="w-8 h-8" />
            <span class="font-medium">{{ authStore.user?.full_name || authStore.user?.username }}</span>
          </div>
        </div>
      </div>

</div>
  </nav>

  <!-- Sidebar (inchangée) -->
  <Teleport to="body">
    <transition
      enter-active-class="transition ease-out duration-200"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition ease-in duration-150"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="showSidebar" class="fixed inset-0 z-50 flex" @click.self="closeSidebar">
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
              <button @click="goToPatients" class="w-full text-left px-5 py-3.5 text-gray-700 hover:bg-cyan-50 rounded-xl transition flex items-center space-x-4">
                <Icon icon="mdi:account-group" class="w-6 h-6 text-cyan-600" />
                <span class="font-medium">Patients</span>
              </button>
              <button @click="goToAppointments" class="w-full text-left px-5 py-3.5 text-gray-700 hover:bg-cyan-50 rounded-xl transition flex items-center space-x-4">
                <Icon icon="mdi:calendar-clock" class="w-6 h-6 text-cyan-600" />
                <span class="font-medium">Rendez-vous</span>
              </button>

               <button @click="goToCalendar" class="w-full text-left px-5 py-3.5 text-gray-700 hover:bg-cyan-50 rounded-xl transition flex items-center space-x-4">
                <Icon icon="mdi:calendar-multiselect" class="w-6 h-6 text-cyan-600" />
                <span class="font-medium">Calendrier</span>
              </button>
              <button @click="showPatientModal = true; closeSidebar()" class="w-full text-left px-5 py-3.5 text-gray-700 hover:bg-cyan-50 rounded-xl transition flex items-center space-x-4">
                <Icon icon="mdi:account-plus" class="w-6 h-6 text-cyan-600" />
                <span class="font-medium">Nouveau patient</span>
              </button>
              <button @click="showAppointmentModal = true; closeSidebar()" class="w-full text-left px-5 py-3.5 text-gray-700 hover:bg-cyan-50 rounded-xl transition flex items-center space-x-4">
                <Icon icon="mdi:calendar-plus" class="w-6 h-6 text-cyan-600" />
                <span class="font-medium">Nouveau RDV</span>
              </button>

              <hr class="my-6 border-gray-200">

              <button @click="logout" class="w-full text-left px-5 py-3.5 text-red-600 hover:bg-red-50 rounded-xl transition flex items-center space-x-4">
                <Icon icon="mdi:logout" class="w-6 h-6" />
                <span class="font-medium">Déconnexion</span>
              </button>
            </nav>
          </div>
        </transition>
        <div class="flex-1 bg-black/30" @click="closeSidebar"></div>
      </div>
    </transition>
  </Teleport>

  <NewPatientModal :visible="showPatientModal" @close="showPatientModal = false" @added="showPatientModal = false" />
  <NewAppointmentModal :visible="showAppointmentModal" @close="showAppointmentModal = false" />
</template>
