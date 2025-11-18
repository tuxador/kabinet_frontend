<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { usePatientStore } from '@/stores/patient'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'added'): void
}>()

const patientStore = usePatientStore()

// Full form matching PatientCreate schema
const form = ref({
  first_name: '',
  last_name: '',
  birth: '',                    // YYYY-MM-DD string
  birth_place: '',
  gender: '' as 'M' | 'F' | 'O' | '',
  adresse: '',
  wilaya_id: null as number | null,
  phone1: '',
  phone2: '',
  profession: '',
  assurance: '',                // Required in your schema
  correspondant: '',
  first_consultation: '',       // Today's date by default?
  // Risk factors
  hypertension: false,
  diabete: false,
  dyslipidemia: false,
  smoker: false,
  obesity: false,
  sedentarity: false,
  heredity: false,
  // Optional medical history
  history: '',
  surgery_history: '',
  allergy: ''
})

const riskFactors = [
  'hypertension',
  'diabete',
  'dyslipidemia',
  'smoker',
  'obesity',
  'sedentarity',
  'heredity'
]
// SINGLE AND ONLY watch – this is the definitive version
watch(
  () => props.visible,
  (visible) => {
    if (visible) {
      // 1. Force today's date for first_consultation (REQUIRED by backend)
      form.value.first_consultation = new Date().toISOString().split('T')[0]

      // 2. Reset all other fields safely
      const fieldsToReset = { ...form.value }
      delete fieldsToReset.first_consultation  // protect this one
      Object.keys(fieldsToReset).forEach((key) => {
        const k = key as keyof typeof form.value
        if (k === 'wilaya_id') form.value[k] = null as any
        else if (['hypertension','diabete','dyslipidemia','smoker','obesity','sedentarity','heredity'].includes(k))
          form.value[k] = false as any
        else if (k === 'gender') form.value[k] = '' as any
        else form.value[k] = '' as any
      })
    }
  },
  { immediate: true } // also run when component is created
)

const isFormValid = computed(() => {
  const f = form.value
  return !!(
    f.first_name?.trim() &&
    f.last_name?.trim() &&
    f.birth &&
    f.birth_place?.trim() &&
    f.gender &&
    f.assurance?.trim()
    // first_consultation is auto-filled → always true
  )
})



const close = () => emit('close')

const handleBackdropClick = (e: MouseEvent) => {
  if (e.target === e.currentTarget) close()
}



const submitForm = async () => {
  if (!isFormValid.value) return

  try {
    console.log('Sending patient:', { ...form.value })  // ← DEBUG: Check this in browser console!

    await patientStore.addPatient({
      ...form.value,
      birth: form.value.birth || null,
      first_consultation: form.value.first_consultation,  // ← THIS LINE WAS MISSING!
      ordonnances: [],
      certificates: []
    })

    emit('added')
    close()
    alert('Patient added successfully!')
  } catch (error: any) {
    console.error('Add failed:', error.response?.data || error)
    const detail = error.response?.data?.detail
    if (detail) {
      if (Array.isArray(detail)) {
        alert('Errors:\n' + detail.map(d => `${d.loc.join(' → ')}: ${d.msg}`).join('\n'))
      } else {
        alert('Error: ' + detail)
      }
    } else {
      alert('Failed to add patient')
    }
  }
}



// ESC to close
const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') close()
}
onMounted(() => document.addEventListener('keydown', handleKeydown))
onUnmounted(() => document.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto py-8"
      @click="handleBackdropClick"
    >
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-full overflow-y-auto">
        <div class="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 class="text-2xl font-bold text-gray-900">Add New Patient</h2>
          <button @click="close" class="text-gray-400 hover:text-gray-600 text-3xl">&times;</button>
        </div>

        <form @submit.prevent="submitForm" class="p-6 space-y-6">
          <!-- Names -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">First Name <span class="text-red-500">*</span></label>
              <input v-model="form.first_name" type="text" required class="w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Last Name <span class="text-red-500">*</span></label>
              <input v-model="form.last_name" type="text" required class="w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500" />
            </div>
          </div>

          <!-- Birth info -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Date of Birth <span class="text-red-500">*</span></label>
              <input v-model="form.birth" type="date" required class="w-full px-3 py-2 border rounded-md" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Place of Birth <span class="text-red-500">*</span></label>
              <input v-model="form.birth_place" type="text" required class="w-full px-3 py-2 border rounded-md" />
            </div>
          </div>

          <!-- Gender & First Consultation -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Gender <span class="text-red-500">*</span></label>
              <select v-model="form.gender" required class="w-full px-3 py-2 border rounded-md">
                <option value="" disabled>Select gender</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="O">Other</option>
              </select>
            </div>
            <div>
            <!-- Hidden but REQUIRED field: first consultation date (today) -->
<input type="hidden" v-model="form.first_consultation" />
            </div>

                   </div>

          <!-- Contact -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Phone 1</label>
              <input v-model="form.phone1" type="tel" class="w-full px-3 py-2 border rounded-md" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Phone 2</label>
              <input v-model="form.phone2" type="tel" class="w-full px-3 py-2 border rounded-md" />
            </div>

<div>
  <label class="block text-sm font-medium text-gray-700 mb-1">Assurance <span class="text-red-500">*</span></label>
  <select v-model="form.assurance" required class="w-full px-3 py-2 border rounded-md focus:ring-indigo-500 focus:border-indigo-500">
    <option value="" disabled>Select assurance</option>
    <option value="CNAS">CNAS</option>
    <option value="CASNOS">CASNOS</option>
    <option value="MILITAIRE">Militaire</option>
    <option value="MUTUELLE">Mutuelle</option>
    <option value="AUTRE">Autre</option>
    <option value="NON_ASSURE">Non assuré</option>
  </select>
</div>

           </div>

          <!-- Address -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input v-model="form.adresse" type="text" class="w-full px-3 py-2 border rounded-md" />
          </div>

<!-- Risk Factors - Fixed for Vue -->
<div>
  <p class="text-sm font-medium text-gray-700 mb-3">Risk Factors</p>
  <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
    <label v-for="key in riskFactors" :key="key" class="flex items-center space-x-2 cursor-pointer">
      <input
        v-model="form[key]"
        type="checkbox"
        class="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
      />
      <span class="text-sm capitalize">{{ key.replace(/_/g, ' ') }}</span>
    </label>
  </div>
</div>


          <!-- Optional notes -->
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Medical History / Allergies</label>
            <textarea v-model="form.history" rows="3" placeholder="Any relevant history or allergies..." class="w-full px-3 py-2 border rounded-md"></textarea>
          </div>

          <!-- Buttons -->
          <div class="flex justify-end space-x-4 pt-4 border-t">
            <button type="button" @click="close" class="px-6 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">
              Cancel
            </button>
            <button
              type="submit"
              :disabled="!isFormValid || patientStore.loading"
              class="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              <span v-if="patientStore.loading" class="mr-2">Adding...</span>
              <span v-else>Add Patient</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
/* Optional: make modal scrollable nicely on small screens */
@media (max-height: 800px) {
  .max-h-full {
    max-height: 95vh;
  }
}
</style>
