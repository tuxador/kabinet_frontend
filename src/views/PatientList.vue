<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePatientStore } from '../stores/patient'
import { useAppointmentStore } from '../stores/appointment'
import AppBar from '../components/AppBar.vue'
import type { Patient } from '../types/patient'  // Fixed: Import from types for consistency

const router = useRouter()
const patientStore = usePatientStore()
const appointmentStore = useAppointmentStore()

const searchQuery = ref('')
const sortBy = ref<'name' | 'birth' | 'lastConsultation'>('name')  // Fixed: 'dob' → 'birth' to match backend
const sortDir = ref<'asc' | 'desc'>('asc')
const currentPage = ref(1)
const itemsPerPage = 10
const error = ref<string | null>(null)  // Added: Error state

onMounted(async () => {
  try {
    // Optional: Load appointments only if needed for last consultation (or move calc to backend)
    await appointmentStore.loadAppointments(1, 50)
    await loadPatients()
  } catch (err) {
    console.error('Failed to load initial data:', err)
    error.value = 'Failed to load patients. Please check your connection and try again.'
  }
})

const loadPatients = async () => {
  try {
    error.value = null  // Clear previous errors
    await patientStore.loadPatients(currentPage.value, itemsPerPage, sortBy.value, sortDir.value, searchQuery.value)
  } catch (err) {
    console.error('Failed to load patients:', err)
    error.value = 'Failed to load patients. Please refresh the page.'
    // Optionally reload appointments if needed
  }
}

const toggleSort = (field: 'name' | 'birth' | 'lastConsultation') => {  // Fixed: 'dob' → 'birth'
  if (sortBy.value === field) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = field
    sortDir.value = 'asc'
  }
  currentPage.value = 1
  loadPatients()
}

const viewPatient = (id: string) => router.push(`/patient/${id}`)

const formatDate = (iso: string): string => {
  if (!iso) return 'N/A'
  const date = new Date(iso)
  return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleDateString('en-US')
}

const getLastConsultation = (patientId: string): string => {
  const appts = appointmentStore.appointments.filter(ap => ap.patient_id === patientId)
  if (appts.length === 0) return 'N/A'
  const last = appts
    .sort((x, y) => {
      const xDate = new Date(x.appointment_datetime)
      const yDate = new Date(y.appointment_datetime)
      return isNaN(yDate.getTime()) ? 1 : isNaN(xDate.getTime()) ? -1 : yDate.getTime() - xDate.getTime()
    })[0]
  return formatDate(last.appointment_datetime)
}
</script>

<template>
  <div class="h-full">
    <AppBar />
    <main class="container mx-auto py-8 px-4">
      <div class="mb-6 flex justify-between items-center">
        <h1 class="text-3xl font-bold text-gray-900">Patients</h1>
        <div class="relative max-w-md">
          <input
            v-model="searchQuery"
            @input="currentPage = 1; loadPatients()"
            type="text"
            placeholder="Search by name or email..."
            class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          />
          <Icon icon="mdi:magnifying-glass" class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        </div>
      </div>

      <!-- Error Message -->
      <div v-if="error" class="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
        {{ error }}
        <button @click="loadPatients" class="ml-2 underline hover:no-underline">Retry</button>
      </div>

      <div v-if="patientStore.loading" class="text-center py-8">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
        <p class="mt-2 text-gray-500">Loading patients...</p>
      </div>

      <div v-else-if="error || !patientStore.patients.length" class="text-center py-8 text-gray-500">
        {{ error || 'No patients found.' }}
      </div>

      <div v-else class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200 bg-white shadow-md rounded-lg">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name
                <button @click="toggleSort('name')" class="ml-1 text-gray-400 hover:text-gray-600">
                  <Icon
                    :icon="sortBy === 'name' ? (sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin') : 'mdi:arrow-up-down-thin'"
                    class="w-4 h-4"
                  />
                </button>
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                DOB
                <button @click="toggleSort('birth')" class="ml-1 text-gray-400 hover:text-gray-600">  <!-- Fixed: 'dob' → 'birth' -->
                  <Icon
                    :icon="sortBy === 'birth' ? (sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin') : 'mdi:arrow-up-down-thin'"
                    class="w-4 h-4"
                  />
                </button>
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Last Consultation
                <button @click="toggleSort('lastConsultation')" class="ml-1 text-gray-400 hover:text-gray-600">
                  <Icon
                    :icon="sortBy === 'lastConsultation' ? (sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin') : 'mdi:arrow-up-down-thin'"
                    class="w-4 h-4"
                  />
                </button>
              </th>
              <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr v-for="patient in patientStore.patients" :key="patient.id" class="hover:bg-gray-50">
              <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                {{ patient.first_name }} {{ patient.last_name }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ formatDate(patient.birth) }}  <!-- Fixed: patient.birth -->
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {{ getLastConsultation(patient.id) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <button
                  @click="viewPatient(patient.id)"
                  class="text-indigo-600 hover:text-indigo-900"
                >
                  View Details
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination (add if backend returns total; omitted for brevity, but use patientStore.total if added to store) -->
    </main>
  </div>
</template>
