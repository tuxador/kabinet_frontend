<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'
import type { Patient } from '../types/patient'
import type { Appointment } from '../types/appointment'
import { Icon } from '@iconify/vue'

const props = defineProps<{
  patientId: string
  patient?: Patient
}>()

const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()

const showModal = ref(false)
const today = new Date().toISOString().split('T')[0]

// --- Pagination State ---
const currentPage = ref(1)
const itemsPerPage = 5
const sortField = 'appointment_datetime'
const sortDirection = 'desc'

// Synced Form Structure (Added 'id' for editing)
const form = ref({
  id: null as number | null, // Null = New, Number = Edit
  patient_id: props.patientId,
  date: today,
  time: new Date().toTimeString().slice(0,5),
  consultation: true,
  EKG: false,
  echography: false,
  ABPM: false,
  Holter: false,
  stress_test: false,
  emergency: false,
  paid: 0
})

// --- Fetching Logic ---
const fetchAppointments = async () => {
  await appointmentStore.loadAppointments(
    currentPage.value,
    itemsPerPage,
    sortField,
    sortDirection,
    '',
    props.patientId
  )
}

onMounted(() => {
  fetchAppointments()
})

watch(() => props.patientId, () => {
  currentPage.value = 1
  fetchAppointments()
})

const totalPages = computed(() => Math.ceil(appointmentStore.total / itemsPerPage) || 1)
const patientSchedules = computed(() => appointmentStore.appointments)

const changePage = (newPage: number) => {
  if (newPage >= 1 && newPage <= totalPages.value) {
    currentPage.value = newPage
    fetchAppointments()
  }
}

const formatDateTime = (dt: string) => new Date(dt).toLocaleString('en-US', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
})

// Helper for Badges
const getTestBadges = (appt: Appointment) => {
  const badges = []
  if (appt.consultation) badges.push({ label: 'CS', color: 'bg-blue-100 text-blue-800' })
  if (appt.EKG) badges.push({ label: 'EKG', color: 'bg-cyan-100 text-cyan-800' })
  if (appt.echography) badges.push({ label: 'ECHO', color: 'bg-green-100 text-green-800' })
  if (appt.ABPM) badges.push({ label: 'ABPM', color: 'bg-yellow-100 text-yellow-800' })
  if (appt.Holter) badges.push({ label: 'HOLTER', color: 'bg-purple-100 text-purple-800' })
  if (appt.stress_test) badges.push({ label: 'STRESS', color: 'bg-orange-100 text-orange-800' })
  if (appt.emergency) badges.push({ label: 'URGENT', color: 'bg-red-100 text-red-800 font-bold' })
  return badges
}

// --- Actions ---

const openNewModal = () => {
  // Reset form for new entry
  form.value = {
    id: null,
    patient_id: props.patientId,
    date: today,
    time: new Date().toTimeString().slice(0, 5),
    consultation: true,
    EKG: false,
    echography: false,
    ABPM: false,
    Holter: false,
    stress_test: false,
    emergency: false,
    paid: 0
  }
  showModal.value = true
}

const openEditModal = (appt: Appointment) => {
  // Populate form with existing data
  const dt = new Date(appt.appointment_datetime)
  form.value = {
    id: appt.id,
    patient_id: appt.patient_id,
    date: dt.toISOString().split('T')[0], // Extract YYYY-MM-DD
    time: dt.toTimeString().slice(0, 5),  // Extract HH:MM
    consultation: appt.consultation,
    EKG: appt.EKG,
    echography: appt.echography,
    ABPM: appt.ABPM,
    Holter: appt.Holter,
    stress_test: appt.stress_test,
    emergency: appt.emergency,
    paid: appt.paid
  }
  showModal.value = true
}

const deleteAppointment = async (id: number) => {
  if (!confirm('Are you sure you want to delete this appointment?')) return
  try {
    await appointmentStore.deleteAppointment(id)
    fetchAppointments() // Refresh list
  } catch (err) {
    alert('Failed to delete appointment')
    console.error(err)
  }
}

const submitForm = async () => {
  const datetime = `${form.value.date}T${form.value.time}:00`

  const payload = {
    patient_id: props.patientId,
    appointment_datetime: datetime,
    consultation: form.value.consultation,
    EKG: form.value.EKG,
    echography: form.value.echography,
    ABPM: form.value.ABPM,
    Holter: form.value.Holter,
    stress_test: form.value.stress_test,
    emergency: form.value.emergency,
    paid: form.value.paid
  }

  try {
    if (form.value.id) {
      // EDIT Mode
      await appointmentStore.updateAppointment(form.value.id, payload)
    } else {
      // CREATE Mode
      await appointmentStore.addAppointment(payload)
    }
    showModal.value = false
    fetchAppointments()
  } catch (err) {
    alert('Failed to save appointment')
    console.error(err)
  }
}
</script>

<template>
  <div class="bg-white rounded-lg shadow border border-gray-200 flex flex-col h-full">
    <div class="px-6 py-4 border-b bg-gray-50 flex justify-between items-center">
      <h2 class="text-lg font-bold text-gray-800">Appointments</h2>
      <button @click="openNewModal" class="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition shadow-sm text-sm font-medium">
        <Icon icon="mdi:calendar-plus" class="w-5 h-5" />
        Schedule Visit
      </button>
    </div>

    <div class="overflow-x-auto flex-grow">
      <table v-if="patientSchedules.length" class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-100">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Date & Time</th>
            <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Tests</th>
            <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Payment</th>
            <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200 bg-white">
          <tr v-for="appt in patientSchedules" :key="appt.id" class="hover:bg-gray-50 transition-colors">
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              {{ formatDateTime(appt.appointment_datetime) }}
            </td>
            <td class="px-6 py-4">
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="(badge, idx) in getTestBadges(appt)"
                  :key="idx"
                  class="px-2.5 py-0.5 rounded-full text-xs font-semibold border"
                  :class="[badge.color, 'border-transparent']"
                >
                  {{ badge.label }}
                </span>
                <span v-if="getTestBadges(appt).length === 0" class="text-gray-400 text-xs italic">No specific tests</span>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium" :class="appt.paid > 0 ? 'text-green-600' : 'text-gray-400'">
              {{ appt.paid > 0 ? `${appt.paid} DZD` : 'Unpaid' }}
            </td>

            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
              <div class="flex justify-end gap-2">
                <button
                  @click="openEditModal(appt)"
                  class="p-1.5 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-colors"
                  title="Edit"
                >
                  <Icon icon="mdi:pencil" class="w-4 h-4" />
                </button>
                <button
                  @click="deleteAppointment(appt.id)"
                  class="p-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded-md transition-colors"
                  title="Delete"
                >
                  <Icon icon="mdi:trash-can" class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="text-center py-12 text-gray-500 bg-white">
        <Icon icon="mdi:calendar-blank" class="w-12 h-12 mx-auto text-gray-300 mb-3" />
        <p>No appointments recorded for this patient.</p>
      </div>
    </div>

    <div v-if="totalPages > 1" class="bg-gray-50 px-6 py-3 border-t border-gray-200 flex items-center justify-between">
      <div class="text-sm text-gray-500">
        Page {{ currentPage }} of {{ totalPages }}
      </div>
      <div class="flex space-x-2">
        <button
          @click="changePage(currentPage - 1)"
          :disabled="currentPage === 1"
          class="px-3 py-1 bg-white border border-gray-300 rounded text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Prev
        </button>
        <button
          @click="changePage(currentPage + 1)"
          :disabled="currentPage === totalPages"
          class="px-3 py-1 bg-white border border-gray-300 rounded text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </button>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="showModal = false">
        <div class="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
          <div class="p-5 border-b bg-white sticky top-0 z-10 flex justify-between items-center">
            <h2 class="text-xl font-bold text-gray-800">
              {{ form.id ? 'Edit Appointment' : 'New Appointment' }}
            </h2>
            <button @click="showModal = false" class="text-gray-400 hover:text-gray-600">
              <Icon icon="mdi:close" class="w-6 h-6" />
            </button>
          </div>

          <form @submit.prevent="submitForm" class="p-6 space-y-5">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1">Date *</label>
                <input v-model="form.date" type="date" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500" />
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1">Time *</label>
                <input v-model="form.time" type="time" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500" />
              </div>
            </div>

            <div class="bg-gray-50 p-3 rounded-lg border border-gray-200">
              <p class="text-xs font-bold text-gray-500 uppercase mb-2">Tests</p>
              <div class="grid grid-cols-2 gap-3">
                <label class="flex items-center space-x-2"><input v-model="form.consultation" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">Consultation</span></label>
                <label class="flex items-center space-x-2"><input v-model="form.EKG" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">ECG</span></label>
                <label class="flex items-center space-x-2"><input v-model="form.echography" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">Echo</span></label>
                <label class="flex items-center space-x-2"><input v-model="form.ABPM" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">ABPM</span></label>
                <label class="flex items-center space-x-2"><input v-model="form.Holter" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">Holter</span></label>
                <label class="flex items-center space-x-2"><input v-model="form.stress_test" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">Stress Test</span></label>
              </div>
            </div>

            <div class="space-y-3">
              <label class="flex items-center space-x-3 p-2 border border-red-100 bg-red-50 rounded-lg cursor-pointer">
                <input v-model="form.emergency" type="checkbox" class="text-red-600 rounded focus:ring-red-500" />
                <span class="text-sm font-bold text-red-700">Urgent Appointment</span>
              </label>

              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1">Payment (DZD)</label>
                <input v-model.number="form.paid" type="number" min="0" class="w-full px-3 py-2 border border-gray-300 rounded-lg" />
              </div>
            </div>

            <div class="flex justify-end gap-3 pt-2">
              <button type="button" @click="showModal = false" class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium">Cancel</button>
              <button type="submit" class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium shadow-sm">
                {{ form.id ? 'Update' : 'Add' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>


<!-- <script setup lang="ts"> -->
<!-- import { ref, computed, onMounted, watch } from 'vue' -->
<!-- import { useAppointmentStore } from '../stores/appointment' -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import type { Patient } from '../types/patient' -->
<!-- import type { Appointment } from '../types/appointment' -->
<!-- import { Icon } from '@iconify/vue' -->

<!-- const props = defineProps<{ -->
  <!-- patientId: string -->
  <!-- patient?: Patient -->
<!-- }>() -->

<!-- const appointmentStore = useAppointmentStore() -->
<!-- const patientStore = usePatientStore() -->

<!-- const showModal = ref(false) -->
<!-- const today = new Date().toISOString().split('T')[0] -->

<!-- // --- Pagination State --- -->
<!-- const currentPage = ref(1) -->
<!-- const itemsPerPage = 5 // Smaller number since it's a detailed view -->
<!-- const sortField = 'appointment_datetime' -->
<!-- const sortDirection = 'desc' -->

<!-- // Synced Form Structure -->
<!-- const form = ref({ -->
  <!-- patient_id: props.patientId, -->
  <!-- date: today, -->
  <!-- time: new Date().toTimeString().slice(0,5), -->
  <!-- consultation: true, -->
  <!-- EKG: false, -->
  <!-- echography: false, -->
  <!-- ABPM: false, -->
  <!-- Holter: false, -->
  <!-- stress_test: false, -->
  <!-- emergency: false, -->
  <!-- paid: 0 -->
<!-- }) -->

<!-- // --- Fetching Logic --- -->
<!-- const fetchAppointments = async () => { -->
  <!-- await appointmentStore.loadAppointments( -->
    <!-- currentPage.value, -->
    <!-- itemsPerPage, -->
    <!-- sortField, -->
    <!-- sortDirection, -->
    <!-- '',             // No search query needed here -->
    <!-- props.patientId // Filter by specific patient -->
  <!-- ) -->
<!-- } -->

<!-- onMounted(() => { -->
  <!-- fetchAppointments() -->
<!-- }) -->

<!-- // Watch for patient ID changes (if component is reused) -->
<!-- watch(() => props.patientId, () => { -->
  <!-- currentPage.value = 1 -->
  <!-- fetchAppointments() -->
<!-- }) -->

<!-- // Compute total pages from store -->
<!-- const totalPages = computed(() => Math.ceil(appointmentStore.total / itemsPerPage) || 1) -->

<!-- // Direct access to store appointments (since we filtered at the API level) -->
<!-- const patientSchedules = computed(() => appointmentStore.appointments) -->

<!-- const changePage = (newPage: number) => { -->
  <!-- if (newPage >= 1 && newPage <= totalPages.value) { -->
    <!-- currentPage.value = newPage -->
    <!-- fetchAppointments() -->
  <!-- } -->
<!-- } -->

<!-- const formatDateTime = (dt: string) => new Date(dt).toLocaleString('en-US', { -->
  <!-- weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' -->
<!-- }) -->

<!-- // Helper for Badges -->
<!-- const getTestBadges = (appt: Appointment) => { -->
  <!-- const badges = [] -->
  <!-- if (appt.consultation) badges.push({ label: 'CS', color: 'bg-blue-100 text-blue-800' }) -->
  <!-- if (appt.EKG) badges.push({ label: 'EKG', color: 'bg-cyan-100 text-cyan-800' }) -->
  <!-- if (appt.echography) badges.push({ label: 'ECHO', color: 'bg-green-100 text-green-800' }) -->
  <!-- if (appt.ABPM) badges.push({ label: 'ABPM', color: 'bg-yellow-100 text-yellow-800' }) -->
  <!-- if (appt.Holter) badges.push({ label: 'HOLTER', color: 'bg-purple-100 text-purple-800' }) -->
  <!-- if (appt.stress_test) badges.push({ label: 'STRESS', color: 'bg-orange-100 text-orange-800' }) -->
  <!-- if (appt.emergency) badges.push({ label: 'URGENT', color: 'bg-red-100 text-red-800 font-bold' }) -->
  <!-- return badges -->
<!-- } -->

<!-- const submitForm = async () => { -->
  <!-- const datetime = `${form.value.date}T${form.value.time}:00` -->

  <!-- const payload = { -->
    <!-- patient_id: props.patientId, -->
    <!-- appointment_datetime: datetime, -->
    <!-- consultation: form.value.consultation, -->
    <!-- EKG: form.value.EKG, -->
    <!-- echography: form.value.echography, -->
    <!-- ABPM: form.value.ABPM, -->
    <!-- Holter: form.value.Holter, -->
    <!-- stress_test: form.value.stress_test, -->
    <!-- emergency: form.value.emergency, -->
    <!-- paid: form.value.paid -->
  <!-- } -->

  <!-- try { -->
    <!-- await appointmentStore.addAppointment(payload) -->
    <!-- showModal.value = false -->
    <!-- // Refresh the current page to show the new item -->
    <!-- fetchAppointments() -->
  <!-- } catch (err) { -->
    <!-- alert('Failed to add appointment') -->
    <!-- console.error(err) -->
  <!-- } -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="bg-white rounded-lg shadow border border-gray-200 flex flex-col h-full"> -->
    <!-- <div class="px-6 py-4 border-b bg-gray-50 flex justify-between items-center"> -->
      <!-- <h2 class="text-lg font-bold text-gray-800">Appointments</h2> -->
      <!-- <button @click="showModal = true" class="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition shadow-sm text-sm font-medium"> -->
        <!-- <Icon icon="mdi:calendar-plus" class="w-5 h-5" /> -->
        <!-- Schedule Visit -->
      <!-- </button> -->
    <!-- </div> -->

    <!-- <div class="overflow-x-auto flex-grow"> -->
      <!-- <table v-if="patientSchedules.length" class="min-w-full divide-y divide-gray-200"> -->
        <!-- <thead class="bg-gray-100"> -->
          <!-- <tr> -->
            <!-- <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Date & Time</th> -->
            <!-- <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Tests</th> -->
            <!-- <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Payment</th> -->
          <!-- </tr> -->
        <!-- </thead> -->
        <!-- <tbody class="divide-y divide-gray-200 bg-white"> -->
          <!-- <tr v-for="appt in patientSchedules" :key="appt.id" class="hover:bg-gray-50 transition-colors"> -->
            <!-- <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900"> -->
              <!-- {{ formatDateTime(appt.appointment_datetime) }} -->
            <!-- </td> -->
            <!-- <td class="px-6 py-4"> -->
              <!-- <div class="flex flex-wrap gap-2"> -->
                <!-- <span -->
                  <!-- v-for="(badge, idx) in getTestBadges(appt)" -->
                  <!-- :key="idx" -->
                  <!-- class="px-2.5 py-0.5 rounded-full text-xs font-semibold border" -->
                  <!-- :class="[badge.color, 'border-transparent']" -->
                <!-- > -->
                  <!-- {{ badge.label }} -->
                <!-- </span> -->
                <!-- <span v-if="getTestBadges(appt).length === 0" class="text-gray-400 text-xs italic">No specific tests</span> -->
              <!-- </div> -->
            <!-- </td> -->
            <!-- <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium" :class="appt.paid > 0 ? 'text-green-600' : 'text-gray-400'"> -->
              <!-- {{ appt.paid > 0 ? `${appt.paid} DZD` : 'Unpaid' }} -->
            <!-- </td> -->
          <!-- </tr> -->
        <!-- </tbody> -->
      <!-- </table> -->
      <!-- <div v-else class="text-center py-12 text-gray-500 bg-white"> -->
        <!-- <Icon icon="mdi:calendar-blank" class="w-12 h-12 mx-auto text-gray-300 mb-3" /> -->
        <!-- <p>No appointments recorded for this patient.</p> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- <div v-if="totalPages > 1" class="bg-gray-50 px-6 py-3 border-t border-gray-200 flex items-center justify-between"> -->
      <!-- <div class="text-sm text-gray-500"> -->
        <!-- Page {{ currentPage }} of {{ totalPages }} -->
      <!-- </div> -->
      <!-- <div class="flex space-x-2"> -->
        <!-- <button -->
          <!-- @click="changePage(currentPage - 1)" -->
          <!-- :disabled="currentPage === 1" -->
          <!-- class="px-3 py-1 bg-white border border-gray-300 rounded text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed" -->
        <!-- > -->
          <!-- Prev -->
        <!-- </button> -->
        <!-- <button -->
          <!-- @click="changePage(currentPage + 1)" -->
          <!-- :disabled="currentPage === totalPages" -->
          <!-- class="px-3 py-1 bg-white border border-gray-300 rounded text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed" -->
        <!-- > -->
          <!-- Next -->
        <!-- </button> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- <Teleport to="body"> -->
      <!-- <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="showModal = false"> -->
        <!-- <div class="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"> -->
          <!-- <div class="p-5 border-b bg-white sticky top-0 z-10 flex justify-between items-center"> -->
            <!-- <h2 class="text-xl font-bold text-gray-800">New Appointment</h2> -->
            <!-- <button @click="showModal = false" class="text-gray-400 hover:text-gray-600"> -->
              <!-- <Icon icon="mdi:close" class="w-6 h-6" /> -->
            <!-- </button> -->
          <!-- </div> -->

          <!-- <form @submit.prevent="submitForm" class="p-6 space-y-5"> -->
            <!-- <div class="grid grid-cols-2 gap-4"> -->
              <!-- <div> -->
                <!-- <label class="block text-sm font-semibold text-gray-700 mb-1">Date *</label> -->
                <!-- <input v-model="form.date" type="date" :min="today" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <label class="block text-sm font-semibold text-gray-700 mb-1">Time *</label> -->
                <!-- <input v-model="form.time" type="time" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500" /> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="bg-gray-50 p-3 rounded-lg border border-gray-200"> -->
              <!-- <p class="text-xs font-bold text-gray-500 uppercase mb-2">Tests</p> -->
              <!-- <div class="grid grid-cols-2 gap-3"> -->
                <!-- <label class="flex items-center space-x-2"><input v-model="form.consultation" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">Consultation</span></label> -->
                <!-- <label class="flex items-center space-x-2"><input v-model="form.EKG" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">ECG</span></label> -->
                <!-- <label class="flex items-center space-x-2"><input v-model="form.echography" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">Echo</span></label> -->
                <!-- <label class="flex items-center space-x-2"><input v-model="form.ABPM" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">ABPM</span></label> -->
                <!-- <label class="flex items-center space-x-2"><input v-model="form.Holter" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">Holter</span></label> -->
                <!-- <label class="flex items-center space-x-2"><input v-model="form.stress_test" type="checkbox" class="text-indigo-600 rounded" /> <span class="text-sm">Stress Test</span></label> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="space-y-3"> -->
              <!-- <label class="flex items-center space-x-3 p-2 border border-red-100 bg-red-50 rounded-lg cursor-pointer"> -->
                <!-- <input v-model="form.emergency" type="checkbox" class="text-red-600 rounded focus:ring-red-500" /> -->
                <!-- <span class="text-sm font-bold text-red-700">Urgent Appointment</span> -->
              <!-- </label> -->

              <!-- <div> -->
                <!-- <label class="block text-sm font-semibold text-gray-700 mb-1">Payment (DZD)</label> -->
                <!-- <input v-model.number="form.paid" type="number" min="0" class="w-full px-3 py-2 border border-gray-300 rounded-lg" /> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex justify-end gap-3 pt-2"> -->
              <!-- <button type="button" @click="showModal = false" class="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium">Cancel</button> -->
              <!-- <button type="submit" class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium shadow-sm">Add</button> -->
            <!-- </div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->
    <!-- </Teleport> -->
  <!-- </div> -->
<!-- </template> -->
