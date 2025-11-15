<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { usePatientStore } from '../stores/patient'
import { useAppointmentStore } from '../stores/appointment'
import AppBar from '../components/AppBar.vue'
import type { Patient } from '../stores/patient'

const router = useRouter()
const patientStore = usePatientStore()
const appointmentStore = useAppointmentStore()

const searchQuery = ref('')
const sortBy = ref<'name' | 'dob' | 'lastConsultation'>('name')
const sortDir = ref<'asc' | 'desc'>('asc')
const currentPage = ref(1)
const itemsPerPage = 10

onMounted(async () => {
  await appointmentStore.loadAppointments(1, 50)  // Load all appointments for last consultation calc (or optimize with backend join)
  await loadPatients()
})

const loadPatients = async () => {
  await patientStore.loadPatients(currentPage.value, itemsPerPage, sortBy.value, sortDir.value, searchQuery.value)
}

const toggleSort = (field: 'name' | 'dob' | 'lastConsultation') => {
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

const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US')

const getLastConsultation = (patientId: string) => {
  const appts = appointmentStore.appointments.filter(ap => ap.patient_id === patientId)
  if (appts.length === 0) return 'N/A'
  const last = appts.sort((x, y) => new Date(y.appointment_datetime).getTime() - new Date(x.appointment_datetime).getTime())[0]
  return new Date(last.appointment_datetime).toLocaleDateString('en-US')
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

      <div v-if="patientStore.loading" class="text-center py-8">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
      </div>

      <div v-else-if="!patientStore.patients.length" class="text-center py-8 text-gray-500">
        No patients found.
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
                <button @click="toggleSort('dob')" class="ml-1 text-gray-400 hover:text-gray-600">
                  <Icon
                    :icon="sortBy === 'dob' ? (sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin') : 'mdi:arrow-up-down-thin'"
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
                {{ formatDate(patient.birth) }}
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
    </main>
  </div>
</template>
