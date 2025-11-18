<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { usePatientStore } from '@/stores/patient'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'added'): void
}>()

const patientStore = usePatientStore()

// Full form
const form = ref({
  first_name: '',
  last_name: '',
  birth: '',
  birth_place: '',
  gender: '' as 'M' | 'F' | 'O' | '',
  adresse: '',
  wilaya_id: null as number | null,
  phone1: '',
  phone2: '',
  profession: '',
  assurance: '',
  correspondant: '',
  first_consultation: '',
  hypertension: false,
  diabete: false,
  dyslipidemia: false,
  smoker: false,
  obesity: false,
  sedentarity: false,
  heredity: false,
  history: '',
  surgery_history: '',
  allergy: '',
  weight: null as number | null,
  length: null as number | null,
  tags: [] as number[]
})

// Fixed risk factors list
const riskFactors = [
  'hypertension', 'diabete', 'dyslipidemia', 'smoker',
  'obesity', 'sedentarity', 'heredity'
]

// Load wilayas and tags from store (you can add these methods to patientStore)
const wilayas = ref<{ id: number; wilaya: string }[]>([])
const tags = ref<{ id: number; tag: string }[]>([])

// Load data when modal opens
watch(() => props.visible, async (val) => {
  if (val) {
    form.value.first_consultation = new Date().toISOString().split('T')[0]

    try {
      wilayas.value = await patientStore.loadWilayas?.() || []
      tags.value = await patientStore.loadTags?.() || []
    } catch (e) {
      console.error('Failed to load dropdowns:', e)
    }

    // Reset form
    Object.keys(form.value).forEach(key => {
      if (key === 'first_consultation') return
      if (key === 'wilaya_id' || key === 'weight' || key === 'length') (form.value as any)[key] = null
      else if (riskFactors.includes(key)) (form.value as any)[key] = false
      else if (key === 'gender') (form.value as any)[key] = ''
      else if (key === 'tags') (form.value as any)[key] = []
      else (form.value as any)[key] = ''
    })
  }
}, { immediate: true })

const isFormValid = computed(() => {
  const f = form.value
  return !!(
    f.first_name?.trim() &&
    f.last_name?.trim() &&
    f.birth &&
    f.birth_place?.trim() &&
    f.gender &&
    f.assurance?.trim()
  )
})

const close = () => emit('close')

const handleBackdropClick = (e: MouseEvent) => {
  if (e.target === e.currentTarget) close()
}

const submitForm = async () => {
  if (!isFormValid.value) return

  try {
    await patientStore.addPatient({
      ...form.value,
      ordonnances: [],
      certificates: [],
      tags: form.value.tags
    })

    emit('added')
    close()
  } catch (error: any) {
    console.error('Add patient failed:', error.response?.data || error)
    alert('Error: ' + (error.response?.data?.detail?.[0]?.msg || 'Unknown error'))
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" @click="handleBackdropClick">
      <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-full overflow-y-auto">
        <div class="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
          <h2 class="text-2xl font-bold">Add New Patient</h2>
          <button @click="close" class="text-3xl">&times;</button>
        </div>

        <form @submit.prevent="submitForm" class="p-6 space-y-6">
          <!-- First / Last Name -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1">First Name *</label>
              <input v-model="form.first_name" required class="w-full px-3 py-2 border rounded-md" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Last Name *</label>
              <input v-model="form.last_name" required class="w-full px-3 py-2 border rounded-md" />
            </div>
          </div>

          <!-- Birth -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1">Date of Birth *</label>
              <input v-model="form.birth" type="date" required class="w-full px-3 py-2 border rounded-md" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Place of Birth *</label>
              <input v-model="form.birth_place" required class="w-full px-3 py-2 border rounded-md" />
            </div>
          </div>

          <!-- Gender & Assurance -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1">Gender *</label>
              <select v-model="form.gender" required class="w-full px-3 py-2 border rounded-md">
                <option value="" disabled>Select</option>
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="O">Other</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Assurance *</label>
              <select v-model="form.assurance" required class="w-full px-3 py-2 border rounded-md">
                <option value="" disabled>Select</option>
                <option value="CNAS">CNAS</option>
                <option value="CASNOS">CASNOS</option>
                <option value="MILITAIRE">Militaire</option>
                <option value="MUTUELLE">Mutuelle</option>
                <option value="AUTRE">Autre</option>
                <option value="NON_ASSURE">Non assuré</option>
              </select>
            </div>
          </div>

          <!-- Wilaya Dropdown -->
          <div>
            <label class="block text-sm font-medium mb-1">Wilaya</label>
            <select v-model="form.wilaya_id" class="w-full px-3 py-2 border rounded-md">
              <option :value="null">None</option>
              <option v-for="w in wilayas" :key="w.id" :value="w.id">{{ w.wilaya }}</option>
            </select>
          </div>

          <!-- Height & Weight -->
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium mb-1">Height (cm)</label>
              <input v-model.number="form.length" type="number" step="0.1" class="w-full px-3 py-2 border rounded-md" />
            </div>
            <div>
              <label class="block text-sm font-medium mb-1">Weight (kg)</label>
              <input v-model.number="form.weight" type="number" class="w-full px-3 py-2 border rounded-md" />
            </div>
          </div>

          <!-- Tags -->
          <div>
            <p class="text-sm font-medium mb-2">Tags</p>
            <div class="grid grid-cols-3 gap-3">
              <label v-for="t in tags" :key="t.id" class="flex items-center space-x-2">
                <input v-model="form.tags" type="checkbox" :value="t.id" class="rounded text-indigo-600" />
                <span class="text-sm">{{ t.tag }}</span>
              </label>
            </div>
          </div>

          <!-- Risk Factors -->
          <div>
            <p class="text-sm font-medium mb-2">Risk Factors</p>
            <div class="grid grid-cols-3 gap-3">
              <label v-for="key in riskFactors" :key="key" class="flex items-center space-x-2">
                <input v-model="form[key]" type="checkbox" class="rounded text-indigo-600" />
                <span class="text-sm capitalize">{{ key.replace(/_/g, ' ') }}</span>
              </label>
            </div>
          </div>

          <!-- Buttons -->
          <div class="flex justify-end gap-4 pt-4 border-t">
            <button type="button" @click="close" class="px-6 py-2 bg-gray-300 rounded-md">Cancel</button>
            <button
              type="submit"
              :disabled="!isFormValid || patientStore.loading"
              class="px-6 py-2 bg-indigo-600 text-white rounded-md disabled:opacity-50"
            >
              {{ patientStore.loading ? 'Adding...' : 'Add Patient' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>
