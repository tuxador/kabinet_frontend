<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'
import type { Appointment } from '../types/appointment'  // Fixed: Import from types

const props = defineProps<{
  patientId: string,  // Keep for compatibility
  patient?: { first_name: string; last_name: string }  // Added: Optional full patient for name display
}>()

const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()

// Load appointments for this patient on mount (filtered)
onMounted(async () => {
  await appointmentStore.loadAppointments(1, 50, 'appointment_datetime', 'asc', '', props.patientId)  // Load with patient filter
})

const patientSchedules = computed(() =>
  appointmentStore.appointments.filter(appt => appt.patient_id === props.patientId)  // Fixed: patient_id (snake_case)
)

const sortedPatientSchedules = computed(() =>
  [...patientSchedules.value].sort((a, b) =>
    new Date(a.appointment_datetime).getTime() - new Date(b.appointment_datetime).getTime()  // Fixed: appointment_datetime
  )
)

const formatDateTime = (isoString: string): string => {
  if (!isoString) return 'N/A'
  return new Date(isoString).toLocaleString('en-US')
}

const getTestBadges = (appointment: Appointment): any[] => [
  { label: 'CS', active: appointment.consultation || appointment.cs, color: 'bg-blue-100 text-blue-800' },  // Alias for backend variations
  { label: 'ECG', active: appointment.ecg, color: 'bg-cyan-100 text-cyan-800' },
  { label: 'ABPM', active: appointment.abpm, color: 'bg-yellow-100 text-yellow-800' },
  { label: 'ECHO', active: appointment.echo, color: 'bg-green-100 text-green-800' },
  { label: 'STRESS TEST', active: appointment.stressTest, color: 'bg-orange-100 text-orange-800' }
].filter(badge => badge.active)

// Local modal state
const showModal = ref(false)

const today = computed(() => new Date().toISOString().split('T')[0])

const form = ref({
  patient_id: props.patientId,  // Fixed: snake_case, string
  date: '',
  time: '',
  reason: '',
  notes: '',
  cs: false,
  ecg: false,
  abpm: false,
  echo: false,
  stressTest: false
})

const isFormValid = computed(() => {
  return form.value.patient_id && form.value.date && form.value.time && form.value.reason
})

watch(() => showModal.value, (newVal) => {
  if (newVal) {
    form.value = {
      ...form.value,
      patient_id: props.patientId,
      date: '',
      time: '',
      reason: '',
      notes: '',
      cs: false,
      ecg: false,
      abpm: false,
      echo: false,
      stressTest: false
    }
  }
})

const closeModal = (): void => {
  showModal.value = false
}

const handleBackdropClick = (e: MouseEvent): void => {
  if (e.target === e.currentTarget) closeModal()
}

const submitForm = async (): Promise<void> => {  // Made async for error handling
  if (!isFormValid.value) return
  const dateTime = new Date(`${form.value.date}T${form.value.time}:00`).toISOString()
  const newAppt = {
    patient_id: form.value.patient_id,  // Fixed: snake_case
    appointment_datetime: dateTime,  // Fixed: snake_case
    reason: form.value.reason,
    notes: form.value.notes || '',
    consultation: form.value.cs,  // Fixed: Map to backend field
    ecg: form.value.ecg,
    abpm: form.value.abpm,
    echo: form.value.echo,
    stressTest: form.value.stressTest,
    emergency: false,  // Default
    paid: 0  // Default
  }
  try {
    await appointmentStore.addAppointment(newAppt)
    closeModal()
    // Reload to reflect new appointment
    await appointmentStore.loadAppointments(1, 50, 'appointment_datetime', 'asc', '', props.patientId)
  } catch (error) {
    console.error('Failed to add appointment:', error)
    alert('Failed to add appointment. Please try again.')
  }
}

const handleKeydown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape') closeModal()
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onUnmounted(() => document.removeEventListener('keydown', handleKeydown))

// Fixed: Use passed patient prop first, fallback to store search
const patientName = computed(() => {
  if (props.patient) {
    return `${props.patient.first_name || 'Unknown'} ${props.patient.last_name || ''}`.trim() || 'Unknown Patient'
  }
  const patient = patientStore.patients.find(p => p.id === props.patientId)
  return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient'
})
</script>

<template>
  <div>
    <!-- Add Button -->
    <div class="mb-4 flex justify-end">
      <button
        @click="showModal = true"
        class="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors text-sm"
      >
        <Icon icon="mdi:calendar-plus" class="w-4 h-4 mr-2" />
        Add Appointment
      </button>
    </div>

    <!-- Table -->
    <div v-if="sortedPatientSchedules.length" class="overflow-x-auto">
      <table class="min-w-full divide-y divide-gray-200 bg-white shadow-md rounded-lg">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date & Time</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reason</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tests</th>
            <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Notes</th>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <tr v-for="appt in sortedPatientSchedules" :key="appt.id" class="hover:bg-gray-50">
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {{ formatDateTime(appt.appointment_datetime) }}  <!-- Fixed: appointment_datetime -->
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{{ appt.reason }}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm">
              <div v-if="getTestBadges(appt).length" class="flex flex-wrap gap-1">
                <span
                  v-for="badge in getTestBadges(appt)"
                  :key="badge.label"
                  :class="['px-2 py-1 rounded-full text-xs font-semibold', badge.color]"
                >
                  {{ badge.label }}
                </span>
              </div>
              <span v-else class="text-gray-400 text-xs italic">No tests</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-500">{{ appt.notes || '' }}</td>  <!-- Guard: notes -->
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="text-gray-500">No schedules found.</p>

    <!-- Local Add Modal -->
    <Teleport to="body">
      <div
        v-if="showModal"
        class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
        @click="handleBackdropClick"
      >
        <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto shadow-xl">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-2xl font-bold text-gray-900">Add New Appointment</h2>
            <button @click="closeModal" class="text-gray-400 hover:text-gray-600 text-2xl font-bold" aria-label="Close">
              &times;
            </button>
          </div>
          <form @submit.prevent="submitForm" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Patient</label>
              <input
                :value="patientName"
                disabled
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100 cursor-not-allowed"
              />  <!-- Fixed: Now uses passed patient or store fallback -->
            </div>
            <div>
              <label for="date" class="block text-sm font-medium text-gray-700 mb-1">Date *</label>
              <input
                v-model="form.date"
                id="date"
                type="date"
                required
                :min="today"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div>
              <label for="time" class="block text-sm font-medium text-gray-700 mb-1">Time *</label>
              <input
                v-model="form.time"
                id="time"
                type="time"
                required
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div>
              <label for="reason" class="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
              <input
                v-model="form.reason"
                id="reason"
                type="text"
                required
                placeholder="e.g., Routine Checkup"
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <div>
              <label for="notes" class="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea
                v-model="form.notes"
                id="notes"
                rows="3"
                placeholder="Additional details..."
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              ></textarea>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Tests</label>
              <div class="grid grid-cols-2 gap-2">
                <label class="flex items-center space-x-2">
                  <input v-model="form.cs" type="checkbox" class="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                  <span class="text-sm text-gray-700">CS</span>
                </label>
                <label class="flex items-center space-x-2">
                  <input v-model="form.ecg" type="checkbox" class="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                  <span class="text-sm text-gray-700">ECG</span>
                </label>
                <label class="flex items-center space-x-2">
                  <input v-model="form.abpm" type="checkbox" class="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                  <span class="text-sm text-gray-700">ABPM</span>
                </label>
                <label class="flex items-center space-x-2">
                  <input v-model="form.echo" type="checkbox" class="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                  <span class="text-sm text-gray-700">ECHO</span>
                </label>
                <label class="flex items-center space-x-2">
                  <input v-model="form.stressTest" type="checkbox" class="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                  <span class="text-sm text-gray-700">STRESS TEST</span>
                </label>
              </div>
            </div>
            <div class="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                @click="closeModal"
                class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                :disabled="!isFormValid"
                class="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-400 transition-colors"
              >
                Add Appointment
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>
