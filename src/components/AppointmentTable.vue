<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'
import { Icon } from '@iconify/vue'
import type { Appointment } from '../types/appointment'
import NewAppointmentModal from './NewAppointmentModal.vue'

const router = useRouter()
const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()

// --- CHANGED: Date Filters instead of Search Query ---
const startDate = ref('')
const endDate = ref('')

const sortBy = ref<'appointment_datetime' | 'reason'>('appointment_datetime')
const sortDir = ref<'asc' | 'desc'>('desc')
const currentPage = ref(1)
const itemsPerPage = 10
const showAppointmentModal = ref(false)

const loadData = async () => {
  await Promise.all([
    appointmentStore.loadAppointments(1, 200, 'appointment_datetime', 'desc'),
    patientStore.loadPatients(1, 1000)
  ])
}

onMounted(() => {
  loadData()
})

const getPatient = (patientId: string) => {
  return patientStore.patients.find(p => p.id === patientId)
}

const getPatientName = (patientId: string): string => {
  const patient = getPatient(patientId)
  return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient'
}

const formatDate = (dateKey: string): string => {
  const dateStr = new Date(dateKey).toLocaleDateString('fr-FR', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  })
  return dateStr.charAt(0).toUpperCase() + dateStr.slice(1)
}

const formatTime = (dateTime: string): string => {
  return new Date(dateTime).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

const getAge = (birthDate: string) => {
  if (!birthDate) return ''
  const today = new Date()
  const birth = new Date(birthDate)
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--
  }
  return age
}

const getTestBadges = (appt: Appointment) => {
  const badges = []
  if (appt.emergency) badges.push({ label: 'URGENT', color: 'bg-red-100 text-red-800 font-bold border-red-200' })
  if (appt.consultation) badges.push({ label: 'CS', color: 'bg-blue-50 text-blue-700 border-blue-100' })
  if (appt.EKG) badges.push({ label: 'ECG', color: 'bg-cyan-50 text-cyan-700 border-cyan-100' })
  if (appt.echography) badges.push({ label: 'Echo', color: 'bg-green-50 text-green-700 border-green-100' })
  if (appt.tsa) badges.push({ label: 'TSA', color: 'bg-purple-50 text-purple-700 border-purple-100' })
  if (appt.mi) badges.push({ label: 'MI', color: 'bg-orange-50 text-orange-700 border-orange-100' })
  if (appt.ABPM) badges.push({ label: 'ABPM', color: 'bg-yellow-50 text-yellow-700 border-yellow-100' })
  if (appt.Holter) badges.push({ label: 'Holter', color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100' })
  if (appt.stress_test) badges.push({ label: 'Stress', color: 'bg-pink-50 text-pink-700 border-pink-100' })
  return badges
}

// --- CHANGED: Filtering Logic ---
const filteredAppointments = computed(() => {
  let appointments = [...appointmentStore.appointments]

  // Filter by Start Date
  if (startDate.value) {
    appointments = appointments.filter(appt => appt.appointment_datetime >= startDate.value)
  }

  // Filter by End Date (include the whole day)
  if (endDate.value) {
    // Append time to ensure we get appointments up to the end of the selected day
    const endDateTime = endDate.value + 'T23:59:59'
    appointments = appointments.filter(appt => appt.appointment_datetime <= endDateTime)
  }

  return appointments.sort((a, b) => {
    const valA = sortBy.value === 'appointment_datetime' ? new Date(a.appointment_datetime).getTime() : a[sortBy.value]
    const valB = sortBy.value === 'appointment_datetime' ? new Date(b.appointment_datetime).getTime() : b[sortBy.value]

    if (sortDir.value === 'asc') return valA > valB ? 1 : -1
    return valA < valB ? 1 : -1
  })
})

const totalPages = computed(() => Math.ceil(filteredAppointments.value.length / itemsPerPage) || 1)

const paginatedAppointments = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return filteredAppointments.value.slice(start, start + itemsPerPage)
})

const groupedAppointments = computed(() => {
  const groups: Record<string, Appointment[]> = {}
  paginatedAppointments.value.forEach(appt => {
    const dateKey = new Date(appt.appointment_datetime).toISOString().split('T')[0]
    if (!groups[dateKey]) groups[dateKey] = []
    groups[dateKey].push(appt)
  })
  return groups
})

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) currentPage.value = page
}

const openPatient = (patientId: string) => {
  router.push(`/patient/${patientId}`)
}

const toggleSort = (field: 'appointment_datetime' | 'reason') => {
  if (sortBy.value === field) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = field
    sortDir.value = 'asc'
  }
}

const handleAppointmentAdded = async () => {
  showAppointmentModal.value = false
  await loadData()
}

const resetFilters = () => {
  startDate.value = ''
  endDate.value = ''
  currentPage.value = 1
}
</script>

<template>
  <div class="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden flex flex-col">

    <div class="p-4 border-b border-gray-200 bg-gray-50 flex flex-col md:flex-row justify-between items-center gap-4">

      <div class="flex items-center gap-3 w-full md:w-auto overflow-x-auto">
        <div class="flex items-center gap-2 bg-white border border-gray-300 rounded-lg px-3 py-1.5 shadow-sm focus-within:ring-2 focus-within:ring-cyan-500">
          <span class="text-xs text-gray-500 font-bold uppercase">Du</span>
          <input
            v-model="startDate"
            @change="currentPage = 1"
            type="date"
            class="text-sm border-none p-0 focus:ring-0 text-gray-700 bg-transparent outline-none"
          />
        </div>

        <Icon icon="mdi:arrow-right" class="text-gray-400 w-4 h-4" />

        <div class="flex items-center gap-2 bg-white border border-gray-300 rounded-lg px-3 py-1.5 shadow-sm focus-within:ring-2 focus-within:ring-cyan-500">
          <span class="text-xs text-gray-500 font-bold uppercase">Au</span>
          <input
            v-model="endDate"
            @change="currentPage = 1"
            type="date"
            class="text-sm border-none p-0 focus:ring-0 text-gray-700 bg-transparent outline-none"
          />
        </div>

        <button
          v-if="startDate || endDate"
          @click="resetFilters"
          class="p-1.5 text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
          title="Reset filters"
        >
          <Icon icon="mdi:filter-off" class="w-5 h-5" />
        </button>
      </div>

      <div class="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
        <div class="text-sm text-gray-500 hidden md:block">
          {{ filteredAppointments.length }} appointments found
        </div>

        <button
          @click="showAppointmentModal = true"
          class="flex items-center gap-2 px-4 py-2 text-cyan-700 bg-cyan-50 hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 rounded-lg transition-colors shadow-sm font-medium text-sm"
        >
          <Icon icon="mdi:calendar-plus" class="w-5 h-5" />
          New Appointment
        </button>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-100 text-gray-700">
          <tr>
            <th scope="col" class="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-cyan-700" @click="toggleSort('appointment_datetime')">
              Time <Icon icon="mdi:sort" class="inline w-3 h-3" />
            </th>
            <th scope="col" class="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider">
              Patient
            </th>
            <th scope="col" class="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-cyan-700" @click="toggleSort('reason')">
              Reason <Icon icon="mdi:sort" class="inline w-3 h-3" />
            </th>
            <th scope="col" class="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider">
              Tests & Flags
            </th>
            <th scope="col" class="px-6 py-3 text-right text-xs font-bold uppercase tracking-wider">
              Action
            </th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <template v-for="[dateKey, groupAppts] in Object.entries(groupedAppointments)" :key="dateKey">
            <tr class="bg-gray-50 border-b border-gray-200">
              <td colspan="5" class="px-6 py-2 text-sm font-semibold text-gray-800">
                <div class="flex items-center gap-2">
                  <Icon icon="mdi:calendar-blank" class="w-4 h-4 text-cyan-600" />
                  {{ formatDate(dateKey) }}
                </div>
              </td>
            </tr>

            <tr v-for="appt in groupAppts" :key="appt.id" class="hover:bg-cyan-50/30 transition-colors group">
              <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-600">
                {{ formatTime(appt.appointment_datetime) }}
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <div class="h-8 w-8 rounded-full bg-cyan-100 flex items-center justify-center text-cyan-700 font-bold text-xs mr-3">
                    {{ getPatientName(appt.patient_id).charAt(0) }}
                  </div>
                  <div>
                    <div class="text-sm font-medium text-gray-900">
                      {{ getPatientName(appt.patient_id) }}
                    </div>
                    <div class="text-xs text-gray-500" v-if="getPatient(appt.patient_id)?.birth">
                      {{ getAge(getPatient(appt.patient_id)?.birth) }} ans
                    </div>
                  </div>
                  <Icon v-if="getPatient(appt.patient_id)?.gender === 'M'" icon="mdi:gender-male" class="w-4 h-4 ml-2 text-blue-500" />
                  <Icon v-if="getPatient(appt.patient_id)?.gender === 'F'" icon="mdi:gender-female" class="w-4 h-4 ml-2 text-pink-500" />
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                {{ appt.reason || 'Visit' }}
                <div v-if="appt.notes" class="text-xs text-gray-400 truncate max-w-[150px]">{{ appt.notes }}</div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="(badge, idx) in getTestBadges(appt)"
                    :key="idx"
                    class="px-2 py-0.5 rounded text-xs font-medium border"
                    :class="badge.color"
                  >
                    {{ badge.label }}
                  </span>
                  <span v-if="getTestBadges(appt).length === 0" class="text-gray-400 text-xs italic">No tests</span>
                </div>
              </td>
              <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <button
                  @click="openPatient(appt.patient_id)"
                  class="text-cyan-700 hover:text-cyan-900 bg-cyan-50 hover:bg-cyan-100 hover:text-cyan-800 px-3 py-1 rounded-md transition-colors font-medium border border-cyan-100"
                >
                  View Details
                </button>
              </td>
            </tr>
          </template>
          <tr v-if="filteredAppointments.length === 0">
            <td colspan="5" class="px-6 py-12 text-center text-gray-500">
              <Icon icon="mdi:calendar-remove" class="w-12 h-12 mx-auto text-gray-300 mb-2" />
              <p>No appointments found for this period.</p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="totalPages > 1" class="bg-gray-50 px-4 py-3 border-t border-gray-200 flex items-center justify-between sm:px-6">
      <div class="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
        <div>
          <p class="text-sm text-gray-700">
            Page <span class="font-medium">{{ currentPage }}</span> of <span class="font-medium">{{ totalPages }}</span>
          </p>
        </div>
        <nav class="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
          <button @click="goToPage(currentPage - 1)" :disabled="currentPage === 1" class="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
            <Icon icon="mdi:chevron-left" class="w-5 h-5" />
          </button>
          <button @click="goToPage(currentPage + 1)" :disabled="currentPage === totalPages" class="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">
            <Icon icon="mdi:chevron-right" class="w-5 h-5" />
          </button>
        </nav>
      </div>
    </div>

    <NewAppointmentModal :visible="showAppointmentModal" @close="showAppointmentModal = false" @added="handleAppointmentAdded" />
  </div>
</template>

<!-- <script setup lang="ts"> -->
<!-- import { computed, ref, onMounted } from 'vue' -->
<!-- import { useRouter } from 'vue-router' -->
<!-- import { useAppointmentStore } from '../stores/appointment' -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import { Icon } from '@iconify/vue' -->
<!-- import type { Appointment } from '../types/appointment' -->
<!-- import NewAppointmentModal from './NewAppointmentModal.vue' -->

<!-- const router = useRouter() -->
<!-- const appointmentStore = useAppointmentStore() -->
<!-- const patientStore = usePatientStore() -->

<!-- const searchQuery = ref('') -->
<!-- const sortBy = ref<'appointment_datetime' | 'reason'>('appointment_datetime') -->
<!-- const sortDir = ref<'asc' | 'desc'>('desc') -->
<!-- const currentPage = ref(1) -->
<!-- const itemsPerPage = 10 -->
<!-- const showAppointmentModal = ref(false) -->

<!-- const loadData = async () => { -->
  <!-- await Promise.all([ -->
    <!-- appointmentStore.loadAppointments(1, 200, 'appointment_datetime', 'desc'), -->
    <!-- patientStore.loadPatients(1, 1000) -->
  <!-- ]) -->
<!-- } -->

<!-- onMounted(() => { -->
  <!-- loadData() -->
<!-- }) -->

<!-- const getPatient = (patientId: string) => { -->
  <!-- return patientStore.patients.find(p => p.id === patientId) -->
<!-- } -->

<!-- const getPatientName = (patientId: string): string => { -->
  <!-- const patient = getPatient(patientId) -->
  <!-- return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient' -->
<!-- } -->


<!-- const formatDate = (dateKey: string): string => { -->
  <!-- // Use 'fr-FR' for French dates -->
  <!-- const dateStr = new Date(dateKey).toLocaleDateString('fr-FR', { -->
    <!-- weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' -->
  <!-- }) -->
  <!-- // Capitalize the first letter (e.g., "lundi" -> "Lundi") -->
  <!-- return dateStr.charAt(0).toUpperCase() + dateStr.slice(1) -->
<!-- } -->

<!-- const formatTime = (dateTime: string): string => { -->
  <!-- return new Date(dateTime).toLocaleTimeString('fr-FR', { -->
    <!-- hour: '2-digit', -->
    <!-- minute: '2-digit', -->
    <!-- hour12: false // <--- Forces 24-hour format (13:00 instead of 01:00 PM) -->
  <!-- }) -->
<!-- } -->





<!-- const getAge = (birthDate: string) => { -->
  <!-- if (!birthDate) return '' -->
  <!-- const today = new Date() -->
  <!-- const birth = new Date(birthDate) -->
  <!-- let age = today.getFullYear() - birth.getFullYear() -->
  <!-- const m = today.getMonth() - birth.getMonth() -->
  <!-- if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) { -->
    <!-- age-- -->
  <!-- } -->
  <!-- return age -->
  <!-- } -->


<!-- const getTestBadges = (appt: Appointment) => { -->
  <!-- const badges = [] -->
  <!-- if (appt.emergency) badges.push({ label: 'URGENT', color: 'bg-red-100 text-red-800 font-bold border-red-200' }) -->
  <!-- if (appt.consultation) badges.push({ label: 'CS', color: 'bg-blue-50 text-blue-700 border-blue-100' }) -->
  <!-- if (appt.EKG) badges.push({ label: 'ECG', color: 'bg-cyan-50 text-cyan-700 border-cyan-100' }) -->
  <!-- if (appt.echography) badges.push({ label: 'Echo', color: 'bg-green-50 text-green-700 border-green-100' }) -->
  <!-- if (appt.tsa) badges.push({ label: 'TSA', color: 'bg-purple-50 text-purple-700 border-purple-100' }) -->
  <!-- if (appt.mi) badges.push({ label: 'MI', color: 'bg-orange-50 text-orange-700 border-orange-100' }) -->
  <!-- if (appt.ABPM) badges.push({ label: 'ABPM', color: 'bg-yellow-50 text-yellow-700 border-yellow-100' }) -->
  <!-- if (appt.Holter) badges.push({ label: 'Holter', color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100' }) -->
  <!-- if (appt.stress_test) badges.push({ label: 'Stress', color: 'bg-pink-50 text-pink-700 border-pink-100' }) -->
  <!-- return badges -->
<!-- } -->



<!-- const filteredAppointments = computed(() => { -->
  <!-- const query = searchQuery.value.toLowerCase() -->
  <!-- let appointments = [...appointmentStore.appointments] -->

  <!-- if (query) { -->
    <!-- appointments = appointments.filter(appt => { -->
      <!-- const patientName = getPatientName(appt.patient_id).toLowerCase() -->
      <!-- const reason = (appt.reason || '').toLowerCase() -->
      <!-- const notes = (appt.notes || '').toLowerCase() -->
      <!-- return patientName.includes(query) || reason.includes(query) || notes.includes(query) -->
    <!-- }) -->
  <!-- } -->

  <!-- return appointments.sort((a, b) => { -->
    <!-- const valA = sortBy.value === 'appointment_datetime' ? new Date(a.appointment_datetime).getTime() : a[sortBy.value] -->
    <!-- const valB = sortBy.value === 'appointment_datetime' ? new Date(b.appointment_datetime).getTime() : b[sortBy.value] -->

    <!-- if (sortDir.value === 'asc') return valA > valB ? 1 : -1 -->
    <!-- return valA < valB ? 1 : -1 -->
  <!-- }) -->
<!-- }) -->

<!-- const totalPages = computed(() => Math.ceil(filteredAppointments.value.length / itemsPerPage) || 1) -->

<!-- const paginatedAppointments = computed(() => { -->
  <!-- const start = (currentPage.value - 1) * itemsPerPage -->
  <!-- return filteredAppointments.value.slice(start, start + itemsPerPage) -->
<!-- }) -->

<!-- const groupedAppointments = computed(() => { -->
  <!-- const groups: Record<string, Appointment[]> = {} -->
  <!-- paginatedAppointments.value.forEach(appt => { -->
    <!-- const dateKey = new Date(appt.appointment_datetime).toISOString().split('T')[0] -->
    <!-- if (!groups[dateKey]) groups[dateKey] = [] -->
    <!-- groups[dateKey].push(appt) -->
  <!-- }) -->
  <!-- return groups -->
<!-- }) -->

<!-- const goToPage = (page: number) => { -->
  <!-- if (page >= 1 && page <= totalPages.value) currentPage.value = page -->
<!-- } -->

<!-- const openPatient = (patientId: string) => { -->
  <!-- router.push(`/patient/${patientId}`) -->
<!-- } -->

<!-- const toggleSort = (field: 'appointment_datetime' | 'reason') => { -->
  <!-- if (sortBy.value === field) { -->
    <!-- sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc' -->
  <!-- } else { -->
    <!-- sortBy.value = field -->
    <!-- sortDir.value = 'asc' -->
  <!-- } -->
<!-- } -->

<!-- const handleAppointmentAdded = async () => { -->
  <!-- showAppointmentModal.value = false -->
  <!-- await loadData() -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden flex flex-col"> -->

    <!-- <div class="p-4 border-b border-gray-200 bg-gray-50 flex flex-col md:flex-row justify-between items-center gap-4"> -->

      <!-- <div class="relative w-full md:w-96"> -->
        <!-- <input -->
          <!-- v-model="searchQuery" -->
          <!-- @input="currentPage = 1" -->
          <!-- type="text" -->
          <!-- placeholder="Search patient, reason..." -->
          <!-- class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-cyan-500 focus:border-cyan-500 transition-colors shadow-sm" -->
        <!-- /> -->
        <!-- <Icon icon="mdi:magnifying-glass" class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" /> -->
      <!-- </div> -->

      <!-- <div class="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end"> -->
        <!-- <div class="text-sm text-gray-500 hidden md:block"> -->
          <!-- {{ filteredAppointments.length }} appointments found -->
        <!-- </div> -->

        <!-- <button -->
          <!-- @click="showAppointmentModal = true" -->
          <!-- class="flex items-center gap-2 px-4 py-2 text-cyan-700 bg-cyan-50 hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 rounded-lg transition-colors shadow-sm font-medium text-sm" -->
        <!-- > -->
          <!-- <Icon icon="mdi:calendar-plus" class="w-5 h-5" /> -->
          <!-- New Appointment -->
        <!-- </button> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- <div class="overflow-x-auto"> -->
      <!-- <table class="min-w-full divide-y divide-gray-200"> -->
        <!-- <thead class="bg-gray-100 text-gray-700"> -->
          <!-- <tr> -->
            <!-- <th scope="col" class="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-cyan-700" @click="toggleSort('appointment_datetime')"> -->
              <!-- Time <Icon icon="mdi:sort" class="inline w-3 h-3" /> -->
            <!-- </th> -->
            <!-- <th scope="col" class="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider"> -->
              <!-- Patient -->
            <!-- </th> -->
            <!-- <th scope="col" class="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-cyan-700" @click="toggleSort('reason')"> -->
              <!-- Reason <Icon icon="mdi:sort" class="inline w-3 h-3" /> -->
            <!-- </th> -->
            <!-- <th scope="col" class="px-6 py-3 text-left text-xs font-bold uppercase tracking-wider"> -->
              <!-- Tests & Flags -->
            <!-- </th> -->
            <!-- <th scope="col" class="px-6 py-3 text-right text-xs font-bold uppercase tracking-wider"> -->
              <!-- Action -->
            <!-- </th> -->
          <!-- </tr> -->
        <!-- </thead> -->
        <!-- <tbody class="bg-white divide-y divide-gray-200"> -->
          <!-- <template v-for="[dateKey, groupAppts] in Object.entries(groupedAppointments)" :key="dateKey"> -->
            <!-- <tr class="bg-gray-50 border-b border-gray-200"> -->
              <!-- <td colspan="5" class="px-6 py-2 text-sm font-semibold text-gray-800"> -->
                <!-- <div class="flex items-center gap-2"> -->
                  <!-- <Icon icon="mdi:calendar-blank" class="w-4 h-4 text-cyan-600" /> -->
                  <!-- {{ formatDate(dateKey) }} -->
                <!-- </div> -->
              <!-- </td> -->
            <!-- </tr> -->

            <!-- <tr v-for="appt in groupAppts" :key="appt.id" class="hover:bg-cyan-50/30 transition-colors group"> -->
              <!-- <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-600"> -->
                <!-- {{ formatTime(appt.appointment_datetime) }} -->
              <!-- </td> -->
              <!-- <td class="px-6 py-4 whitespace-nowrap"> -->
                <!-- <div class="flex items-center"> -->
                  <!-- <div class="h-8 w-8 rounded-full bg-cyan-100 flex items-center justify-center text-cyan-700 font-bold text-xs mr-3"> -->
                    <!-- {{ getPatientName(appt.patient_id).charAt(0) }} -->
                  <!-- </div> -->
<!-- <div> -->
                    <!-- <div class="text-sm font-medium text-gray-900"> -->
                      <!-- {{ getPatientName(appt.patient_id) }} -->
                    <!-- </div> -->
                    <!-- <div class="text-xs text-gray-500" v-if="getPatient(appt.patient_id)?.birth"> -->
                      <!-- {{ getAge(getPatient(appt.patient_id)?.birth) }} ans -->
                    <!-- </div> -->
                  <!-- </div> -->



                  <!-- <Icon v-if="getPatient(appt.patient_id)?.gender === 'M'" icon="mdi:gender-male" class="w-4 h-4 ml-2 text-blue-500" /> -->
                  <!-- <Icon v-if="getPatient(appt.patient_id)?.gender === 'F'" icon="mdi:gender-female" class="w-4 h-4 ml-2 text-pink-500" /> -->
                <!-- </div> -->
              <!-- </td> -->
              <!-- <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700"> -->
                <!-- {{ appt.reason || 'Visit' }} -->
                <!-- <div v-if="appt.notes" class="text-xs text-gray-400 truncate max-w-[150px]">{{ appt.notes }}</div> -->
              <!-- </td> -->
              <!-- <td class="px-6 py-4 whitespace-nowrap"> -->
                <!-- <div class="flex flex-wrap gap-1.5"> -->
                  <!-- <span -->
                    <!-- v-for="(badge, idx) in getTestBadges(appt)" -->
                    <!-- :key="idx" -->
                    <!-- class="px-2 py-0.5 rounded text-xs font-medium border" -->
                    <!-- :class="badge.color" -->
                  <!-- > -->
                    <!-- {{ badge.label }} -->
                  <!-- </span> -->
                  <!-- <span v-if="getTestBadges(appt).length === 0" class="text-gray-400 text-xs italic">No tests</span> -->
                <!-- </div> -->
              <!-- </td> -->
              <!-- <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium"> -->

                <!-- <button -->
                  <!-- @click="openPatient(appt.patient_id)" -->
                  <!-- class="text-cyan-700 hover:text-cyan-900 bg-cyan-50 hover:bg-cyan-100 hover:text-cyan-800 px-3 py-1 rounded-md transition-colors font-medium border border-cyan-100" -->
                <!-- > -->
                  <!-- View Details -->
                <!-- </button> -->

              <!-- </td> -->
            <!-- </tr> -->
          <!-- </template> -->
          <!-- <tr v-if="filteredAppointments.length === 0"> -->
            <!-- <td colspan="5" class="px-6 py-12 text-center text-gray-500"> -->
              <!-- <Icon icon="mdi:calendar-remove" class="w-12 h-12 mx-auto text-gray-300 mb-2" /> -->
              <!-- No appointments found. -->
            <!-- </td> -->
          <!-- </tr> -->
        <!-- </tbody> -->
      <!-- </table> -->
    <!-- </div> -->

    <!-- <div v-if="totalPages > 1" class="bg-gray-50 px-4 py-3 border-t border-gray-200 flex items-center justify-between sm:px-6"> -->
      <!-- <div class="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between"> -->
        <!-- <div> -->
          <!-- <p class="text-sm text-gray-700"> -->
            <!-- Page <span class="font-medium">{{ currentPage }}</span> of <span class="font-medium">{{ totalPages }}</span> -->
          <!-- </p> -->
        <!-- </div> -->
        <!-- <nav class="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination"> -->
          <!-- <button @click="goToPage(currentPage - 1)" :disabled="currentPage === 1" class="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"> -->
            <!-- <Icon icon="mdi:chevron-left" class="w-5 h-5" /> -->
          <!-- </button> -->
          <!-- <button @click="goToPage(currentPage + 1)" :disabled="currentPage === totalPages" class="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"> -->
            <!-- <Icon icon="mdi:chevron-right" class="w-5 h-5" /> -->
          <!-- </button> -->
        <!-- </nav> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- <NewAppointmentModal :visible="showAppointmentModal" @close="showAppointmentModal = false" @added="handleAppointmentAdded" /> -->
  <!-- </div> -->
<!-- </template> -->
