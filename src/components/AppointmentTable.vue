<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'  // Added: Import onMounted
import { useRouter } from 'vue-router'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'
import type { Appointment } from '../types/appointment'

const router = useRouter()
const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()

const searchQuery = ref('')
const sortBy = ref<'appointment_datetime' | 'reason'>('appointment_datetime')
const sortDir = ref<'asc' | 'desc'>('asc')
const currentPage = ref(1)
const itemsPerPage = 10

onMounted(() => {
  loadAppointments()
})

const loadAppointments = async () => {
  await appointmentStore.loadAppointments(
    currentPage.value,
    itemsPerPage,
    sortBy.value,
    sortDir.value,
    searchQuery.value
  )
}

const toggleSort = (field: 'appointment_datetime' | 'reason') => {
  if (sortBy.value === field) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = field
    sortDir.value = 'asc'
  }
  currentPage.value = 1
  loadAppointments()
}

const paginatedAppointments = computed(() => appointmentStore.appointments)

const totalPages = computed(() => Math.ceil(appointmentStore.total / itemsPerPage) || 1)

const groupedAppointments = computed(() => {
  const groups: Record<string, Appointment[]> = {}
  paginatedAppointments.value.forEach(appt => {
    const dateKey = new Date(appt.appointment_datetime).toISOString().split('T')[0]
    if (!groups[dateKey]) groups[dateKey] = []
    groups[dateKey].push(appt)
  })
  return groups
})

const timeColors = ['bg-blue-50', 'bg-green-50', 'bg-yellow-50', 'bg-purple-50', 'bg-pink-50']

const formatDate = (dateKey: string): string => new Date(dateKey).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

const formatTime = (dateTime: string): string => new Date(dateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })




const getPatientName = (patientId: string): string => {
  const patient = patientStore.patients.find(p => p.id === patientId)
  if (!patient) return 'Loading...'
  return `${patient.first_name || ''} ${patient.last_name || ''}`.trim() || 'Unknown Patient'
}

const getGenderIcon = (patientId: string): string | null => {
  const patient = patientStore.patients.find(p => p.id === patientId)
  if (!patient?.gender) return null
  return patient.gender === 'M' ? 'mdi:gender-male' : 'mdi:gender-female'
}



const getTestBadges = (appointment: Appointment): any[] => [
  { label: 'CS', active: appointment.cs, color: 'bg-blue-100 text-blue-800' },
  { label: 'ECG', active: appointment.ecg, color: 'bg-cyan-100 text-cyan-800' },
  { label: 'ABPM', active: appointment.abpm, color: 'bg-yellow-100 text-yellow-800' },
  { label: 'ECHO', active: appointment.echo, color: 'bg-green-100 text-green-800' },
  { label: 'STRESS TEST', active: appointment.stressTest, color: 'bg-orange-100 text-orange-800' }
].filter(badge => badge.active)

const goToPage = (page: number): void => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    loadAppointments()
  }
}

const nextPage = () => goToPage(currentPage.value + 1)
const prevPage = () => goToPage(currentPage.value - 1)

const openModal = (appointment: Appointment): void => {
  appointmentStore.setSelected(appointment)
  router.push(`/patient/${appointment.patient_id}`)
}
</script>

<template>
  <div class="overflow-x-auto">
    <!-- Searchbar -->
    <div class="mb-4 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
      <div class="relative flex-1 max-w-md">
        <input
          v-model="searchQuery"
          @input="currentPage = 1; loadAppointments()"
          type="text"
          placeholder="Search by patient, reason, or notes..."
          class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
        />
        <Icon icon="mdi:magnifying-glass" class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
      </div>
      <div class="text-sm text-gray-700">
        Showing {{ appointmentStore.appointments.length }} of {{ appointmentStore.total }} appointments
      </div>
    </div>

    <!-- Table -->
    <table v-if="!appointmentStore.loading" class="min-w-full divide-y divide-gray-200 bg-white shadow-md rounded-lg">
      <thead class="bg-gray-50">
        <tr>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Patient
            <button @click="toggleSort('patientName')" class="ml-1 text-gray-400 hover:text-gray-600">
              <Icon :icon="sortBy === 'patientName' ? (sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin') : 'mdi:arrow-up-down-thin'" class="w-4 h-4" />
            </button>
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Date & Time
            <button @click="toggleSort('appointment_datetime')" class="ml-1 text-gray-400 hover:text-gray-600">
              <Icon :icon="sortBy === 'appointment_datetime' ? (sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin') : 'mdi:arrow-up-down-thin'" class="w-4 h-4" />
            </button>
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
            Reason
            <button @click="toggleSort('reason')" class="ml-1 text-gray-400 hover:text-gray-600">
              <Icon :icon="sortBy === 'reason' ? (sortDir === 'asc' ? 'mdi:arrow-up-thin' : 'mdi:arrow-down-thin') : 'mdi:arrow-up-down-thin'" class="w-4 h-4" />
            </button>
          </th>
          <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tests</th>
          <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
        </tr>
      </thead>
      <tbody class="bg-white divide-y divide-gray-200">
        <template v-for="[dateKey, groupAppts] in Object.entries(groupedAppointments)" :key="dateKey">
          <tr class="bg-gray-100">
            <td :colspan="5" class="px-6 py-2 text-sm font-semibold text-gray-700">
              {{ formatDate(dateKey) }} ({{ groupAppts.length }} appointment{{ groupAppts.length > 1 ? 's' : '' }})
            </td>
          </tr>
          <tr
            v-for="(appointment, index) in groupAppts"
            :key="appointment.id"
            class="hover:bg-gray-50 cursor-pointer transition-colors border-b"
            :class="{ 'border-gray-200': index === groupAppts.length - 1 }"
            @click="openModal(appointment)"
          >
<td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
  <div class="flex items-center">
    <!-- Safe name lookup -->
    {{ getPatientName(appointment.patient_id) }}
    <Icon
      v-if="getGenderIcon(appointment.patient_id)"
      :icon="getGenderIcon(appointment.patient_id)"
      :class="['w-4 h-4 ml-2', getGenderIcon(appointment.patient_id) === 'mdi:gender-male' ? 'text-blue-500' : 'text-pink-500']"
    />
  </div>
</td>


            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 border-b rounded" :class="[
                { 'border-transparent': index < groupAppts.length - 1 },
                timeColors[index % timeColors.length]
              ]">
              {{ formatTime(appointment.appointment_datetime) }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 border-b" :class="{ 'border-transparent': index < groupAppts.length - 1 }">
              {{ appointment.reason }}
            </td>

<!-- Tests Column - Fixed & Beautiful -->
<td class="px-6 py-4 whitespace-nowrap text-sm">
  <div class="flex flex-wrap gap-1.5">
    <span v-if="appointment.consultation" class="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
      CS
    </span>
    <span v-if="appointment.ecg" class="px-2.5 py-1 rounded-full text-xs font-medium bg-cyan-100 text-cyan-800">
      ECG
    </span>
    <span v-if="appointment.echo" class="px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
      ECHO
    </span>
    <span v-if="appointment.abpm" class="px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
      ABPM
    </span>
    <span v-if="appointment.stressTest" class="px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
      STRESS TEST
    </span>
    <span v-if="!appointment.consultation && !appointment.ecg && !appointment.echo && !appointment.abpm && !appointment.stressTest"
          class="text-gray-400 text-xs italic">
      No tests
    </span>
  </div>
</td>


            <!-- <td class="px-6 py-4 whitespace-nowrap text-sm border-b" :class="{ 'border-transparent': index < groupAppts.length - 1 }"> -->
              <!-- <div v-if="getTestBadges(appointment).length" class="flex flex-wrap gap-1"> -->
                <!-- <span -->
                  <!-- v-for="badge in getTestBadges(appointment)" -->
                  <!-- :key="badge.label" -->
                  <!-- :class="['px-2 py-1 rounded-full text-xs font-semibold', badge.color]" -->
                <!-- > -->
                  <!-- {{ badge.label }} -->
                <!-- </span> -->
              <!-- </div> -->
              <!-- <span v-else class="text-gray-400 text-xs italic">No tests</span> -->
            <!-- </td> -->
            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium border-b" :class="{ 'border-transparent': index < groupAppts.length - 1 }">
              <button
                @click.stop="openModal(appointment)"
                class="text-indigo-600 hover:text-indigo-900"
              >
                View Details
              </button>
            </td>
          </tr>
        </template>
      </tbody>
    </table>

    <div v-else class="text-center py-8">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
      <p class="mt-2 text-gray-500">Loading appointments...</p>
    </div>

    <!-- Pagination -->
    <div v-if="totalPages > 1" class="mt-4 flex flex-col sm:flex-row justify-between items-center space-y-2 sm:space-y-0">
      <div class="text-sm text-gray-700">
        Page {{ currentPage }} of {{ totalPages }}
      </div>
      <div class="flex space-x-2">
        <button
          @click="goToPage(1)"
          :disabled="currentPage === 1"
          class="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          First
        </button>
        <button
          @click="prevPage"
          :disabled="currentPage === 1"
          class="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Prev
        </button>
        <span class="px-3 py-1 text-sm text-gray-700">
          {{ (currentPage - 1) * itemsPerPage + 1 }} - {{ Math.min(currentPage * itemsPerPage, appointmentStore.total) }} of {{ appointmentStore.total }}
        </span>
        <button
          @click="nextPage"
          :disabled="currentPage === totalPages"
          class="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
        <button
          @click="goToPage(totalPages)"
          :disabled="currentPage === totalPages"
          class="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Last
        </button>
      </div>
    </div>
  </div>
</template>
