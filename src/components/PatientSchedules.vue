<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'
import type { Patient } from '../types/patient'
import type { Appointment } from '../types/appointment'

const props = defineProps<{
  patientId: string
  patient?: Patient
}>()

const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()

// Local patient ref for fallback loading
const localPatient = ref<Patient | null>(null)

// Load appointments and patient (if no prop)
onMounted(async () => {
  await appointmentStore.loadAppointments(1, 50, 'appointment_datetime', 'asc', '', props.patientId)

  // If no patient prop, load it explicitly
  if (!props.patient) {
    try {
      localPatient.value = await patientStore.getPatient(props.patientId)
      console.log('Fetched localPatient in Schedules:', localPatient.value)  // DEBUG: Inspect this in console

      // Optional: Add to store if missing
      if (localPatient.value && !patientStore.patients.some(p => p.id === props.patientId)) {
        patientStore.patients = [...patientStore.patients, localPatient.value]
      }
    } catch (error) {
      console.error('Failed to load patient for schedules:', error)
    }
  } else {
    console.log('Using prop patient in Schedules:', props.patient)  // DEBUG: If prop passed
  }
})

const patientSchedules = computed(() =>
  appointmentStore.appointments.filter(appt => appt.patient_id === props.patientId)
)

const sortedPatientSchedules = computed(() =>
  [...patientSchedules.value].sort((a, b) =>
    new Date(a.appointment_datetime).getTime() - new Date(b.appointment_datetime).getTime()
  )
)

const formatDateTime = (isoString: string): string => {
  if (!isoString) return 'N/A'
  return new Date(isoString).toLocaleString('en-US')
}

const getTestBadges = (appointment: Appointment): any[] => [
  { label: 'CS', active: appointment.consultation || appointment.cs, color: 'bg-blue-100 text-blue-800' },
  { label: 'ECG', active: appointment.ecg, color: 'bg-cyan-100 text-cyan-800' },
  { label: 'ABPM', active: appointment.abpm, color: 'bg-yellow-100 text-yellow-800' },
  { label: 'ECHO', active: appointment.echo, color: 'bg-green-100 text-green-800' },
  { label: 'STRESS TEST', active: appointment.stressTest, color: 'bg-orange-100 text-orange-800' }
].filter(badge => badge.active)

// Local modal state
const showModal = ref(false)

const today = computed(() => new Date().toISOString().split('T')[0])

const form = ref({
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

const submitForm = async (): Promise<void> => {
  if (!isFormValid.value) return
  const dateTime = new Date(`${form.value.date}T${form.value.time}:00`).toISOString()
  const newAppt = {
    patient_id: form.value.patient_id,
    appointment_datetime: dateTime,
    reason: form.value.reason,
    notes: form.value.notes || '',
    consultation: form.value.cs,
    ecg: form.value.ecg,
    abpm: form.value.abpm,
    echo: form.value.echo,
    stressTest: form.value.stressTest,
    emergency: false,
    paid: 0
  }
  try {
    await appointmentStore.addAppointment(newAppt)
    closeModal()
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

// Fixed: Robust name extraction with logging
const patientName = computed(() => {
  let currentPatient = props.patient || localPatient.value

  // Fallback to store if still missing
  if (!currentPatient) {
    currentPatient = patientStore.patients.find(p => p.id === props.patientId)
    console.log('Fallback store patient in Schedules:', currentPatient)  // DEBUG
  }

  console.log('Final currentPatient object:', currentPatient)  // DEBUG: Check fields here

  if (currentPatient) {
    // Robust: Handle missing/null/undefined fields
    const first = (currentPatient.first_name ?? '').toString().trim() || 'Unknown'
    const last = (currentPatient.last_name ?? '').toString().trim() || ''
    const name = `${first} ${last}`.trim()
    return name || 'Unknown Patient'
  }

  return 'Unknown Patient'
})
</script>

<template>
  <!-- Template unchanged -->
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

    <!-- Table (unchanged) -->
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
              {{ formatDateTime(appt.appointment_datetime) }}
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
            <td class="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-500">{{ appt.notes || '' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="text-gray-500">No schedules found.</p>

    <!-- Modal (unchanged) -->
    <Teleport to="body">
      <div v-if="showModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" @click="handleBackdropClick">
        <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto shadow-xl">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-2xl font-bold text-gray-900">Add New Appointment</h2>
            <button @click="closeModal" class="text-gray-400 hover:text-gray-600 text-2xl font-bold" aria-label="Close">&times;</button>
          </div>
          <form @submit.prevent="submitForm" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Patient</label>
              <input
                :value="patientName"
                disabled
                class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-100 cursor-not-allowed"
              />
            </div>
            <!-- Rest of form fields unchanged (date, time, reason, notes, tests, buttons) -->
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>
