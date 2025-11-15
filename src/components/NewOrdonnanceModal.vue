<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { usePatientStore } from '../stores/patient'
import axios from 'axios'
import type { Patient } from '../stores/patient'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'added'): void
}>()

const patientStore = usePatientStore()

const patients = computed(() => patientStore.patients)

const today = computed(() => new Date().toISOString().split('T')[0])

const form = ref({
  patientId: '',
  ordonnanceDate: today.value,
  medications: [] as Array<{
    medoc: string
    poso: string
    qsp: string
  }>
})

const isFormValid = computed(() => {
  return form.value.patientId && form.value.medications.length > 0 && form.value.medications.every(m => m.medoc.trim())
})

const addMedicationSlot = () => {
  if (form.value.medications.length < 15) {
    form.value.medications.push({ medoc: '', poso: '', qsp: '' })
  }
}

const removeMedicationSlot = (index: number) => {
  form.value.medications.splice(index, 1)
}

watch(() => props.visible, (newVal) => {
  if (newVal) {
    form.value = {
      patientId: '',
      ordonnanceDate: today.value,
      medications: [{ medoc: '', poso: '', qsp: '' }]
    }
  }
})

const close = () => emit('close')

const handleBackdropClick = (e: MouseEvent) => {
  if (e.target === e.currentTarget) close()
}

const submitForm = async () => {
  if (!isFormValid.value) return

  // Flatten medications to backend format (medoc1, poso1, qsp1, etc.)
  const formData: any = {
    patient_id: form.value.patientId,
    ordonnance_date: form.value.ordonnanceDate,
  }
  form.value.medications.forEach((med, index) => {
    const i = index + 1
    formData[`medoc${i}`] = med.medoc
    formData[`poso${i}`] = med.poso
    formData[`qsp${i}`] = med.qsp
  })

  try {
    await axios.post('/ordonnances', formData)
    emit('added')
    close()
    alert('Ordonnance added successfully!')
  } catch (error) {
    console.error('Failed to add ordonnance:', error)
    alert('Failed to add ordonnance. Please try again.')
  }
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') close()
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onUnmounted(() => document.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click="handleBackdropClick"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-2xl font-bold text-gray-900">New Ordonnance</h2>
          <button @click="close" class="text-gray-400 hover:text-gray-600 text-2xl font-bold" aria-label="Close">
            &times;
          </button>
        </div>
        <form @submit.prevent="submitForm" class="space-y-4">
          <div>
            <label for="patientId" class="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
            <select
              v-model="form.patientId"
              id="patientId"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="">Select Patient</option>
              <option v-for="patient in patients" :key="patient.id" :value="patient.id">
                {{ patient.first_name }} {{ patient.last_name }}
              </option>
            </select>
          </div>
          <div>
            <label for="ordonnanceDate" class="block text-sm font-medium text-gray-700 mb-1">Date *</label>
            <input
              v-model="form.ordonnanceDate"
              id="ordonnanceDate"
              type="date"
              required
              :max="today"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Medications *</label>
            <div v-for="(med, index) in form.medications" :key="index" class="border border-gray-300 rounded-md p-3 mb-2">
              <div class="grid grid-cols-1 md:grid-cols-3 gap-2 mb-2">
                <div>
                  <label :for="`medoc-${index}`" class="block text-xs font-medium text-gray-700">Medication</label>
                  <input
                    v-model="med.medoc"
                    :id="`medoc-${index}`"
                    type="text"
                    required
                    class="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g., Aspirin"
                  />
                </div>
                <div>
                  <label :for="`poso-${index}`" class="block text-xs font-medium text-gray-700">Posology</label>
                  <input
                    v-model="med.poso"
                    :id="`poso-${index}`"
                    type="text"
                    class="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g., 81mg daily"
                  />
                </div>
                <div>
                  <label :for="`qsp-${index}`" class="block text-xs font-medium text-gray-700">Quantity</label>
                  <input
                    v-model="med.qsp"
                    :id="`qsp-${index}`"
                    type="text"
                    class="w-full px-3 py-2 text-sm border border-gray-200 rounded focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g., 30 tabs"
                  />
                </div>
              </div>
              <button
                type="button"
                @click="removeMedicationSlot(index)"
                v-if="form.medications.length > 1"
                class="px-3 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
              >
                Remove
              </button>
            </div>
            <button
              type="button"
              @click="addMedicationSlot"
              :disabled="form.medications.length >= 15"
              class="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 disabled:opacity-50"
            >
              + Add Medication
            </button>
          </div>
          <div class="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              @click="close"
              class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="!isFormValid"
              class="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-400 transition-colors"
            >
              Add Ordonnance
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
