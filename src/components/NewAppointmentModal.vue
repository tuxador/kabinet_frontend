<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{ (e: 'close'): void }>()

const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()

const today = new Date().toISOString().split('T')[0]

const form = ref({
  patient_id: '' as string,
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

const isFormValid = computed(() => {
  return form.value.patient_id && form.value.date && form.value.time && form.value.reason
})

watch(() => props.visible, (val) => {
  if (val) {
    form.value = {
      patient_id: '',
      date: '',
      time: '',
      reason: '',
      notes: '',
      consultation: true,
      ecg: false,
      echo: false,
      abpm: false,
      stressTest: false
    }
  }
})

const close = () => emit('close')

const submitForm = async () => {
  if (!isFormValid.value) return

  const datetime = `${form.value.date}T${form.value.time}:00`
  const payload = {
    patient_id: form.value.patient_id,
    appointment_datetime: datetime,
    reason: form.value.reason,
    notes: form.value.notes || '',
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
    close()
    alert('Appointment added successfully!')
  } catch (err) {
    alert('Failed to add appointment')
    console.error(err)
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="close">
      <div class="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div class="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
          <h2 class="text-2xl font-bold">New Appointment</h2>
          <button @click="close" class="text-3xl hover:text-gray-600">&times;</button>
        </div>

        <form @submit.prevent="submitForm" class="p-6 space-y-6">
          <!-- Patient Selector -->
          <div>
            <label class="block text-sm font-medium mb-2">Patient *</label>
            <select v-model="form.patient_id" required class="w-full px-4 py-2 border rounded-lg">
              <option value="" disabled>Select patient</option>
              <option v-for="p in patientStore.patients" :key="p.id" :value="p.id">
                {{ p.first_name }} {{ p.last_name }}
              </option>
            </select>
          </div>

          <!-- Date & Time -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-2">Date *</label>
              <input v-model="form.date" type="date" :min="today" required class="w-full px-4 py-2 border rounded-lg" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-2">Time *</label>
              <input v-model="form.time" type="time" required class="w-full px-4 py-2 border rounded-lg" />
            </div>
          </div>

          <!-- Reason & Notes -->
          <div>
            <label class="block text-sm font-medium mb-2">Reason *</label>
            <input v-model="form.reason" type="text" required placeholder="e.g. Follow-up" class="w-full px-4 py-2 border rounded-lg" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Notes</label>
            <textarea v-model="form.notes" rows="3" placeholder="Optional notes..." class="w-full px-4 py-2 border rounded-lg"></textarea>
          </div>

          <!-- Tests -->
          <div>
            <p class="text-sm font-medium mb-3">Requested Tests</p>
            <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
              <label class="flex items-center space-x-2">
                <input v-model="form.consultation" type="checkbox" class="rounded text-indigo-600" />
                <span>Consultation</span>
              </label>
              <label class="flex items-center space-x-2">
                <input v-model="form.ecg" type="checkbox" class="rounded text-indigo-600" />
                <span>ECG</span>
              </label>
              <label class="flex items-center space-x-2">
                <input v-model="form.echo" type="checkbox" class="rounded text-indigo-600" />
                <span>Echography</span>
              </label>
              <label class="flex items-center space-x-2">
                <input v-model="form.abpm" type="checkbox" class="rounded text-indigo-600" />
                <span>ABPM</span>
              </label>
              <label class="flex items-center space-x-2">
                <input v-model="form.stressTest" type="checkbox" class="rounded text-indigo-600" />
                <span>Stress Test</span>
              </label>
            </div>
          </div>

          <!-- Buttons -->
          <div class="flex justify-end gap-4 pt-4 border-t">
            <button type="button" @click="close" class="px-6 py-2 bg-gray-300 rounded-lg hover:bg-gray-400">Cancel</button>
            <button type="submit" :disabled="!isFormValid" class="px-6 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50">
              Add Appointment
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
