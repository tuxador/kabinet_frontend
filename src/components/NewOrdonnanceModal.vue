<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { usePatientStore } from '../stores/patient'
import axios from 'axios'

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

// State
const form = ref({
  patientId: '',
  ordonnanceDate: today.value,
  medications: [] as Array<{
    medoc: string
    poso: string
    qsp: string
  }>
})

// Validation
const isFormValid = computed(() => {
  return (
    form.value.patientId &&
    form.value.medications.length > 0 &&
    form.value.medications.every(m => m.medoc.trim() !== '')
  )
})

// Actions
const addMedicationSlot = () => {
  if (form.value.medications.length < 15) {
    form.value.medications.push({ medoc: '', poso: '', qsp: '' })
  }
}

const removeMedicationSlot = (index: number) => {
  form.value.medications.splice(index, 1)
}

// Watch visibility to reset form
watch(() => props.visible, (newVal) => {
  if (newVal) {
    form.value = {
      patientId: '',
      ordonnanceDate: today.value,
      // Start with one empty slot
      medications: [{ medoc: '', poso: '', qsp: '' }]
    }
  }
})

const close = () => emit('close')

const handleBackdropClick = (e: MouseEvent) => {
  if (e.target === e.currentTarget) close()
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') close()
}

const submitForm = async () => {
  if (!isFormValid.value) return

  // 1. Base payload
  const formData: any = {
    patient_id: form.value.patientId,
    ordonnance_date: form.value.ordonnanceDate,
  }

  // 2. Map the dynamic array to backend fields (medoc1..15, poso1..15, qsp1..15)
  form.value.medications.forEach((med, index) => {
    // Ensure we don't exceed 15 even if UI glitch allowed it
    if (index < 15) {
      const i = index + 1
      formData[`medoc${i}`] = med.medoc
      formData[`poso${i}`] = med.poso
      formData[`qsp${i}`] = med.qsp
    }
  })

  try {
    await axios.post('/ordonnances', formData)
    emit('added')
    close()
    alert('Ordonnance created successfully!')
  } catch (error) {
    console.error('Failed to add ordonnance:', error)
    alert('Failed to add ordonnance. Please check console for details.')
  }
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onUnmounted(() => document.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      @click="handleBackdropClick"
    >
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">

        <div class="flex justify-between items-center p-6 border-b border-gray-100">
          <div>
            <h2 class="text-2xl font-bold text-gray-800">Nouvelle Ordonnance</h2>
            <p class="text-sm text-gray-500 mt-1">Ajoutez jusqu'à 15 médicaments</p>
          </div>
          <button
            @click="close"
            class="p-2 text-gray-400 hover:text-red-500 transition-colors rounded-full hover:bg-red-50"
            aria-label="Close"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="p-6 overflow-y-auto flex-1">
          <form @submit.prevent="submitForm" class="space-y-6">

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-2">Patient *</label>
                <select
                  v-model="form.patientId"
                  required
                  class="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                >
                  <option value="" disabled>Sélectionner un patient</option>
                  <option v-for="patient in patients" :key="patient.id" :value="patient.id">
                    {{ patient.last_name.toUpperCase() }} {{ patient.first_name }}
                  </option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-2">Date *</label>
                <input
                  v-model="form.ordonnanceDate"
                  type="date"
                  required
                  :max="today"
                  class="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                />
              </div>
            </div>

            <div class="border-t border-gray-200 my-4"></div>

            <div>
              <div class="flex justify-between items-end mb-4">
                <label class="block text-sm font-semibold text-gray-700">
                  Prescriptions ({{ form.medications.length }}/15)
                </label>
                <button
                  type="button"
                  @click="addMedicationSlot"
                  :disabled="form.medications.length >= 15"
                  class="text-sm px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-md hover:bg-indigo-100 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <span>+ Ajouter une ligne</span>
                </button>
              </div>

              <div class="hidden md:grid grid-cols-12 gap-4 mb-2 px-1 text-xs font-medium text-gray-500 uppercase tracking-wider">
                <div class="col-span-1 text-center">#</div>
                <div class="col-span-5">Médicament</div>
                <div class="col-span-3">Posologie</div>
                <div class="col-span-2">QSP (Durée)</div>
                <div class="col-span-1"></div>
              </div>

              <div class="space-y-3">
                <div
                  v-for="(med, index) in form.medications"
                  :key="index"
                  class="relative grid grid-cols-1 md:grid-cols-12 gap-3 items-start p-3 bg-gray-50 rounded-lg border border-gray-200 hover:border-indigo-300 transition-colors"
                >
                  <div class="hidden md:flex col-span-1 items-center justify-center h-full mt-2 font-bold text-gray-400">
                    {{ index + 1 }}
                  </div>

                  <div class="col-span-12 md:col-span-5">
                    <label class="md:hidden text-xs font-bold text-gray-500 mb-1 block">Médicament</label>
                    <input
                      v-model="med.medoc"
                      type="text"
                      required
                      placeholder="Nom du médicament..."
                      class="w-full px-3 py-2 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>

                  <div class="col-span-12 md:col-span-3">
                    <label class="md:hidden text-xs font-bold text-gray-500 mb-1 block">Posologie</label>
                    <input
                      v-model="med.poso"
                      type="text"
                      placeholder="Ex: 1 cp/jour"
                      class="w-full px-3 py-2 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>

                  <div class="col-span-10 md:col-span-2">
                    <label class="md:hidden text-xs font-bold text-gray-500 mb-1 block">QSP</label>
                    <input
                      v-model="med.qsp"
                      type="text"
                      placeholder="Ex: 1 mois"
                      class="w-full px-3 py-2 border border-gray-300 rounded focus:ring-indigo-500 focus:border-indigo-500"
                    />
                  </div>

                  <div class="col-span-2 md:col-span-1 flex justify-end md:justify-center mt-1">
                    <button
                      type="button"
                      @click="removeMedicationSlot(index)"
                      :disabled="form.medications.length === 1"
                      class="p-2 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-full transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Retirer la ligne"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              <div class="mt-4">
                 <button
                  type="button"
                  @click="addMedicationSlot"
                  v-if="form.medications.length < 15"
                  class="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-indigo-500 hover:text-indigo-600 hover:bg-indigo-50 transition-all flex items-center justify-center font-medium"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clip-rule="evenodd" />
                  </svg>
                  Ajouter un médicament
                </button>
              </div>
            </div>

          </form>
        </div>

        <div class="p-6 border-t border-gray-100 bg-gray-50 rounded-b-xl flex justify-end space-x-3">
          <button
            type="button"
            @click="close"
            class="px-5 py-2.5 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
          >
            Annuler
          </button>
          <button
            type="button"
            @click="submitForm"
            :disabled="!isFormValid"
            class="px-5 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-all transform active:scale-95"
          >
            Enregistrer l'ordonnance
          </button>
        </div>

      </div>
    </div>
  </Teleport>
</template>
