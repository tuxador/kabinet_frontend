<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePatientStore } from '../stores/patient'
import { useAppointmentStore } from '../stores/appointment'
import AppBar from '../components/AppBar.vue'
import { Icon } from '@iconify/vue'
import type { Patient } from '../types/patient'

const router = useRouter()
const patientStore = usePatientStore()
const appointmentStore = useAppointmentStore()

const searchQuery = ref('')
const sortBy = ref<'last_name' | 'birth'>('last_name')
const sortDir = ref<'asc' | 'desc'>('asc')
const currentPage = ref(1)
const itemsPerPage = 10
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    await appointmentStore.loadAppointments(1, 50)
    await loadPatients()
  } catch (err) {
    console.error('Failed to load initial data:', err)
    error.value = 'Failed to load data. Please check your connection.'
  }
})

const loadPatients = async () => {
  try {
    error.value = null
    await patientStore.loadPatients(
      currentPage.value,
      itemsPerPage,
      sortBy.value,
      sortDir.value,
      searchQuery.value
    )
  } catch (err) {
    console.error('Failed to load patients:', err)
    error.value = 'Failed to load patients.'
  }
}

const totalPages = computed(() => Math.ceil(patientStore.total / itemsPerPage) || 1)

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    loadPatients()
  }
}

const nextPage = () => goToPage(currentPage.value + 1)
const prevPage = () => goToPage(currentPage.value - 1)

const toggleSort = (field: 'last_name' | 'birth') => {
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
  if (!iso) return '—'
  const date = new Date(iso)
  return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleDateString('en-US')
}

const getLastConsultation = (patientId: string): string => {
  const appts = appointmentStore.appointments.filter(ap => ap.patient_id === patientId)
  if (appts.length === 0) return '—'
  const last = appts.sort((x, y) => {
    const xDate = new Date(x.appointment_datetime).getTime()
    const yDate = new Date(y.appointment_datetime).getTime()
    return yDate - xDate
  })[0]
  return formatDate(last.appointment_datetime)
}
</script>

<template>
  <div class="h-full min-h-screen bg-gray-50 flex flex-col">
    <AppBar />

    <main class="flex-grow container mx-auto py-8 px-4">
      <div class="mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <h1 class="text-3xl font-bold text-gray-900">Patients</h1>

        <div class="flex items-center gap-3 w-full md:w-auto">
          <div class="relative flex-grow md:flex-grow-0 md:w-72">
            <input
              v-model="searchQuery"
              @input="currentPage = 1; loadPatients()"
              type="text"
              placeholder="Search by name, phone..."
              class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            />
            <Icon icon="mdi:magnifying-glass" class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          </div>
        </div>
      </div>

      <div v-if="error" class="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm flex justify-between">
        <span>{{ error }}</span>
        <button @click="loadPatients" class="underline hover:no-underline">Retry</button>
      </div>

      <div v-if="patientStore.loading" class="text-center py-12">
        <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto"></div>
        <p class="mt-4 text-gray-500">Loading patients...</p>
      </div>

      <div v-else-if="!error && !patientStore.patients.length" class="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200">
        <Icon icon="mdi:account-off" class="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p class="text-gray-500">No patients found.</p>
      </div>

      <div v-else class="bg-white shadow-md rounded-lg border border-gray-200 overflow-hidden flex flex-col">
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th
                  @click="toggleSort('last_name')"
                  class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 transition-colors select-none"
                >
                  <div class="flex items-center gap-1">
                    Full Name
                    <Icon v-if="sortBy === 'last_name'" :icon="sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin'" class="w-4 h-4" />
                    <Icon v-else icon="mdi:arrow-up-down-thin" class="w-4 h-4 opacity-30" />
                  </div>
                </th>

                <th
                  @click="toggleSort('birth')"
                  class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 transition-colors select-none"
                >
                  <div class="flex items-center gap-1">
                    DOB
                    <Icon v-if="sortBy === 'birth'" :icon="sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin'" class="w-4 h-4" />
                    <Icon v-else icon="mdi:arrow-up-down-thin" class="w-4 h-4 opacity-30" />
                  </div>
                </th>

                <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Phone 1
                </th>

                <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Phone 2
                </th>

                <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Last Visit
                </th>
                <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr v-for="patient in patientStore.patients" :key="patient.id" class="hover:bg-indigo-50/30 transition-colors">

                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  <div class="flex items-center gap-3">
                    <div class="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs">
                      {{ patient.first_name.charAt(0) }}{{ patient.last_name.charAt(0) }}
                    </div>
                    {{ patient.first_name }} {{ patient.last_name }}
                  </div>
                </td>

                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {{ formatDate(patient.birth) }}
                </td>

                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {{ patient.phone1 || '—' }}
                </td>

                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {{ patient.phone2 || '—' }}
                </td>

                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {{ getLastConsultation(patient.id) }}
                </td>

                <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button
                    @click="viewPatient(patient.id)"
                    class="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-md transition-colors"
                  >
                    View
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="bg-gray-50 px-6 py-3 border-t border-gray-200 flex items-center justify-between">
          <div class="text-sm text-gray-500">
            Page <span class="font-medium">{{ currentPage }}</span> of <span class="font-medium">{{ totalPages }}</span>
            <span class="ml-2 hidden sm:inline">({{ patientStore.total }} total)</span>
          </div>
          <div class="flex space-x-2">
            <button
              @click="prevPage"
              :disabled="currentPage === 1"
              class="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Prev
            </button>
            <button
              @click="nextPage"
              :disabled="currentPage === totalPages"
              class="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>



<!-- <script setup lang="ts"> -->
<!-- import { ref, onMounted, computed } from 'vue' -->
<!-- import { useRouter } from 'vue-router' -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import { useAppointmentStore } from '../stores/appointment' -->
<!-- import AppBar from '../components/AppBar.vue' -->
<!-- import { Icon } from '@iconify/vue' -->
<!-- import type { Patient } from '../types/patient' -->

<!-- const router = useRouter() -->
<!-- const patientStore = usePatientStore() -->
<!-- const appointmentStore = useAppointmentStore() -->


<!-- const searchQuery = ref('') -->
<!-- // Initial sort state -->
<!-- const sortBy = ref<'last_name' | 'birth'>('last_name') -->
<!-- const sortDir = ref<'asc' | 'desc'>('asc') -->
<!-- const currentPage = ref(1) -->
<!-- const itemsPerPage = 10 -->
<!-- const error = ref<string | null>(null) -->


<!-- // State for the New Appointment Modal (if you want it here too) -->
<!-- const showAppointmentModal = ref(false) -->

<!-- onMounted(async () => { -->
  <!-- try { -->
    <!-- // Load appointments for "Last Consultation" calculation -->
    <!-- await appointmentStore.loadAppointments(1, 50) -->
    <!-- await loadPatients() -->
  <!-- } catch (err) { -->
    <!-- console.error('Failed to load initial data:', err) -->
    <!-- error.value = 'Failed to load data. Please check your connection.' -->
  <!-- } -->
<!-- }) -->

<!-- const loadPatients = async () => { -->
  <!-- try { -->
    <!-- error.value = null -->
    <!-- await patientStore.loadPatients( -->
      <!-- currentPage.value, -->
      <!-- itemsPerPage, -->
      <!-- sortBy.value, -->
      <!-- sortDir.value, -->
      <!-- searchQuery.value -->
    <!-- ) -->
  <!-- } catch (err) { -->
    <!-- console.error('Failed to load patients:', err) -->
    <!-- error.value = 'Failed to load patients.' -->
  <!-- } -->
<!-- } -->

<!-- // --- Pagination Logic --- -->
<!-- const totalPages = computed(() => Math.ceil(patientStore.total / itemsPerPage) || 1) -->

<!-- const goToPage = (page: number) => { -->
  <!-- if (page >= 1 && page <= totalPages.value) { -->
    <!-- currentPage.value = page -->
    <!-- loadPatients() -->
  <!-- } -->
<!-- } -->

<!-- const nextPage = () => goToPage(currentPage.value + 1) -->
<!-- const prevPage = () => goToPage(currentPage.value - 1) -->
<!-- // ------------------------ -->

<!-- const toggleSort = (field: 'last_name' | 'birth') => { -->
  <!-- if (sortBy.value === field) { -->
    <!-- sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc' -->
  <!-- } else { -->
    <!-- sortBy.value = field -->
    <!-- sortDir.value = 'asc' -->
  <!-- } -->
  <!-- currentPage.value = 1 -->
  <!-- loadPatients() // Triggers server-side reload -->
<!-- } -->




<!-- const viewPatient = (id: string) => router.push(`/patient/${id}`) -->

<!-- const formatDate = (iso: string): string => { -->
  <!-- if (!iso) return 'N/A' -->
  <!-- const date = new Date(iso) -->
  <!-- return isNaN(date.getTime()) ? 'Invalid Date' : date.toLocaleDateString('en-US') -->
<!-- } -->

<!-- const getLastConsultation = (patientId: string): string => { -->
  <!-- const appts = appointmentStore.appointments.filter(ap => ap.patient_id === patientId) -->
  <!-- if (appts.length === 0) return 'N/A' -->
  <!-- const last = appts.sort((x, y) => { -->
    <!-- const xDate = new Date(x.appointment_datetime).getTime() -->
    <!-- const yDate = new Date(y.appointment_datetime).getTime() -->
    <!-- return yDate - xDate // Descending -->
  <!-- })[0] -->
  <!-- return formatDate(last.appointment_datetime) -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="h-full min-h-screen bg-gray-50 flex flex-col"> -->
    <!-- <AppBar /> -->

    <!-- <main class="flex-grow container mx-auto py-8 px-4"> -->
      <!-- <div class="mb-6 flex flex-col md:flex-row justify-between items-center gap-4"> -->
        <!-- <h1 class="text-3xl font-bold text-gray-900">Patients</h1> -->

        <!-- <div class="flex items-center gap-3 w-full md:w-auto"> -->
          <!-- <div class="relative flex-grow md:flex-grow-0 md:w-72"> -->
            <!-- <input -->
              <!-- v-model="searchQuery" -->
              <!-- @input="currentPage = 1; loadPatients()" -->
              <!-- type="text" -->
              <!-- placeholder="Search by name..." -->
              <!-- class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all" -->
            <!-- /> -->
            <!-- <Icon icon="mdi:magnifying-glass" class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" /> -->
          <!-- </div> -->
          <!-- </div> -->
      <!-- </div> -->

      <!-- <div v-if="error" class="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm flex justify-between"> -->
        <!-- <span>{{ error }}</span> -->
        <!-- <button @click="loadPatients" class="underline hover:no-underline">Retry</button> -->
      <!-- </div> -->

      <!-- <div v-if="patientStore.loading" class="text-center py-12"> -->
        <!-- <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto"></div> -->
        <!-- <p class="mt-4 text-gray-500">Loading patients...</p> -->
      <!-- </div> -->

      <!-- <div v-else-if="!error && !patientStore.patients.length" class="text-center py-12 bg-white rounded-lg shadow-sm border border-gray-200"> -->
        <!-- <Icon icon="mdi:account-off" class="w-12 h-12 text-gray-300 mx-auto mb-3" /> -->
        <!-- <p class="text-gray-500">No patients found.</p> -->
      <!-- </div> -->

      <!-- <div v-else class="bg-white shadow-md rounded-lg border border-gray-200 overflow-hidden flex flex-col"> -->
        <!-- <div class="overflow-x-auto"> -->
          <!-- <table class="min-w-full divide-y divide-gray-200"> -->
              <!-- <thead class="bg-gray-50"> -->
                <!-- <tr> -->
                  <!-- <th -->
                  <!-- @click="toggleSort('last_name')" -->
                  <!-- class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 transition-colors select-none" -->
                <!-- > -->
                  <!-- <div class="flex items-center gap-1"> -->
                    <!-- Name -->
                    <!-- <Icon v-if="sortBy === 'last_name'" :icon="sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin'" class="w-4 h-4" /> -->
                    <!-- <Icon v-else icon="mdi:arrow-up-down-thin" class="w-4 h-4 opacity-30" /> -->
                  <!-- </div> -->
                <!-- </th> -->

                <!-- <th -->
                  <!-- @click="toggleSort('birth')" -->
                  <!-- class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-indigo-600 transition-colors select-none" -->
                <!-- > -->
                  <!-- <div class="flex items-center gap-1"> -->
                    <!-- DOB -->
                    <!-- <Icon v-if="sortBy === 'birth'" :icon="sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin'" class="w-4 h-4" /> -->
                    <!-- <Icon v-else icon="mdi:arrow-up-down-thin" class="w-4 h-4 opacity-30" /> -->
                  <!-- </div> -->
                <!-- </th> -->

                <!-- <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider"> -->
                  <!-- Last Visit -->
                <!-- </th> -->
                <!-- <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th> -->
              <!-- </tr> -->
            <!-- </thead> -->


            <!-- <tbody class="bg-white divide-y divide-gray-200"> -->
              <!-- <tr v-for="patient in patientStore.patients" :key="patient.id" class="hover:bg-indigo-50/30 transition-colors"> -->
                <!-- <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900"> -->
                  <!-- <div class="flex items-center gap-3"> -->
                    <!-- <div class="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs"> -->
                      <!-- {{ patient.first_name.charAt(0) }}{{ patient.last_name.charAt(0) }} -->
                    <!-- </div> -->
                    <!-- {{ patient.first_name }} {{ patient.last_name }} -->
                  <!-- </div> -->
                <!-- </td> -->
                <!-- <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500"> -->
                  <!-- {{ formatDate(patient.birth) }} -->
                <!-- </td> -->
                <!-- <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500"> -->
                  <!-- {{ getLastConsultation(patient.id) }} -->
                <!-- </td> -->
                <!-- <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium"> -->
                  <!-- <button @click="viewPatient(patient.id)" class="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-md transition-colors"> -->
                    <!-- View -->
                  <!-- </button> -->
                <!-- </td> -->
              <!-- </tr> -->
            <!-- </tbody> -->
          <!-- </table> -->
        <!-- </div> -->

        <!-- <div class="bg-gray-50 px-6 py-3 border-t border-gray-200 flex items-center justify-between"> -->
          <!-- <div class="text-sm text-gray-500"> -->
            <!-- Page <span class="font-medium">{{ currentPage }}</span> of <span class="font-medium">{{ totalPages }}</span> -->
            <!-- <span class="ml-2 hidden sm:inline">({{ patientStore.total }} total)</span> -->
          <!-- </div> -->
          <!-- <div class="flex space-x-2"> -->
            <!-- <button -->
              <!-- @click="prevPage" -->
              <!-- :disabled="currentPage === 1" -->
              <!-- class="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" -->
            <!-- > -->
              <!-- Prev -->
            <!-- </button> -->
            <!-- <button -->
              <!-- @click="nextPage" -->
              <!-- :disabled="currentPage === totalPages" -->
              <!-- class="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors" -->
            <!-- > -->
              <!-- Next -->
            <!-- </button> -->
          <!-- </div> -->
        <!-- </div> -->
      <!-- </div> -->
    <!-- </main> -->
  <!-- </div> -->
<!-- </template> -->
