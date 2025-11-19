<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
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

const showModal = ref(false)
const today = new Date().toISOString().split('T')[0]

const form = ref({
  patient_id: props.patient.id,
  date: '',
  time: '',
  reason: '',
  notes: '',
  consultation: true,
  ecg: false,
  echo: false,
  abpm: false,
  stressTest: false
})

onMounted(async () => {
  await appointmentStore.loadAppointments(1, 100, 'appointment_datetime', 'desc', '', props.patientId)
})

const patientSchedules = computed(() =>
  appointmentStore.appointments.filter(a => a.patient_id === props.patientId)
)

const sortedSchedules = computed(() =>
  [...patientSchedules.value].sort((a, b) =>
    new Date(b.appointment_datetime).getTime() - new Date(a.appointment_datetime).getTime()
  )
)

const formatDateTime = (dt: string) => new Date(dt).toLocaleString('en-US', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})

// Fixed badges — pure Vue syntax
const testOptions = [
  { key: 'consultation', label: 'CS', color: 'bg-blue-100 text-blue-800' },
  { key: 'ecg', label: 'ECG', color: 'bg-cyan-100 text-cyan-800' },
  { key: 'echo', label: 'ECHO', color: 'bg-green-100 text-green-800' },
  { key: 'abpm', label: 'ABPM', color: 'bg-yellow-100 text-yellow-800' },
  { key: 'stressTest', label: 'STRESS TEST', color: 'bg-orange-100 text-orange-800' }
]

const getTestBadges = (appt: Appointment) =>
  testOptions.filter(opt => appt[opt.key as keyof Appointment])

const patientName = computed(() => {
  const p = props.patient || patientStore.patients.find(p => p.id === props.patientId)
  return p ? `${p.first_name} ${p.last_name}`.trim() : 'Loading...'
})

const submitForm = async () => {
  if (!form.value.date || !form.value.time || !form.value.reason) return

  const payload = {
    patient_id: props.patientId,
    appointment_datetime: `${form.value.date}T${form.value.time}:00`,
    reason: form.value.reason,
    notes: form.value.notes,
    consultation: form.value.consultation,
    ecg: form.value.ecg,
    echo: form.value.echo,
    abpm: form.value.abpm,
    stress_test: form.value.stressTest,
    emergency: false,
    paid: 0
  }

  try {
    await appointmentStore.addAppointment(payload)
    showModal.value = false
    await appointmentStore.loadAppointments(1, 100, 'appointment_datetime', 'desc', '', props.patientId)
  } catch (err) {
    alert('Failed to add appointment')
  }
}
</script>

<template>
  <div class="bg-white rounded-lg shadow">
    <!-- Header -->
    <div class="px-6 py-4 border-b flex justify-between items-center">
      <h2 class="text-xl font-semibold">Appointments</h2>
      <button @click="showModal = true" class="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
        <Icon icon="mdi:calendar-plus" class="w-5 h-5" />
        New Appointment
      </button>
    </div>

    <!-- Table -->
    <div class="overflow-x-auto">
      <table v-if="sortedSchedules.length" class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date & Time</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tests</th>
            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Notes</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200">
          <tr v-for="appt in sortedSchedules" :key="appt.id" class="hover:bg-gray-50">
            <td class="px-6 py-4 text-sm">{{ formatDateTime(appt.appointment_datetime) }}</td>
            <td class="px-6 py-4 text-sm font-medium">{{ appt.reason }}</td>
            <td class="px-6 py-4">
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="badge in getTestBadges(appt)"
                  :key="badge.key"
                  class="px-2.5 py-1 rounded-full text-xs font-medium"
                  :class="badge.color"
                >
                  {{ badge.label }}
                </span>
                <span v-if="getTestBadges(appt).length === 0" class="text-gray-400 text-xs italic">No tests</span>
              </div>
            </td>
            <td class="px-6 py-4 text-sm text-gray-500">{{ appt.notes || '—' }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else class="text-center py-12 text-gray-500">No appointments yet.</div>
    </div>

    <!-- Modal -->
    <Teleport to="body">
      <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="showModal = false">
        <div class="bg-white rounded-lg shadow-2xl max-w-md w-full">
          <div class="p-6 border-b">
            <h2 class="text-2xl font-bold">New Appointment for {{ patientName }}</h2>
          </div>
          <form @submit.prevent="submitForm" class="p-6 space-y-5">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium mb-1">Date *</label>
                <input v-model="form.date" type="date" :min="today" required class="w-full px-4 py-2 border rounded-lg" />
              </div>
              <div>
                <label class="block text-sm font-medium mb-1">Time *</label>
                <input v-model="form.time" type="time" required class="w-full px-4 py-2 border rounded-lg" />
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Reason *</label>
              <input v-model="form.reason" type="text" required class="w-full px-4 py-2 border rounded-lg" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Notes</label>
              <textarea v-model="form.notes" rows="3" class="w-full px-4 py-2 border rounded-lg"></textarea>
            </div>
            <div>
              <p class="text-sm font-medium mb-3">Tests</p>
              <div class="space-y-2">
                <label v-for="opt in testOptions" :key="opt.key" class="flex items-center gap-3">
                  <input v-model="form[opt.key]" type="checkbox" class="rounded text-indigo-600" />
                  <span>{{ opt.label }}</span>
                </label>
              </div>
            </div>
            <div class="flex justify-end gap-3 pt-4 border-t">
              <button type="button" @click="showModal = false" class="px-5 py-2 bg-gray-300 rounded-lg">Cancel</button>
              <button type="submit" class="px-5 py-2 bg-indigo-600 text-white rounded-lg">Add Appointment</button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>
