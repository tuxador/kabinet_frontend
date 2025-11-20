<script setup lang="ts">
import { ref, watch } from 'vue'
import { usePatientStore } from '../stores/patient'
import { Icon } from '@iconify/vue' // Assuming Icon is available and needed

const props = defineProps<{
  patient: any
}>()

const patientStore = usePatientStore()
const isEditing = ref(false)

// Define the form with all fields, including new history and risk factors
const formDemographics = ref({
  first_name: '',
  last_name: '',
  birth: '',
  birth_place: '',
  gender: '' as 'M' | 'F' | 'O',
  adresse: '',
  phone1: '',
  phone2: '',
  profession: '',
  assurance: '',
  // NEW History Fields
  surgery_history: '' as string | null,
  allergy: '' as string | null,
  // NEW Risk Factors
  hypertension: false,
  diabetes: false,
  dyslipidemia: false,
  smoker: false,
  sedentarity: false,
  heredity: false,
})

// Define risk factors data for iteration and display in template
const riskFactors = [
  { key: 'hypertension', label: 'Hypertension' },
  { key: 'diabetes', label: 'Diabetes' },
  { key: 'dyslipidemia', label: 'Dyslipidemia' },
  { key: 'smoker', label: 'Smoker' },
  { key: 'sedentarity', label: 'Sedentarity' },
  { key: 'heredity', label: 'Heredity' }
] as const

// Helper to get class for risk factors (true=blue, false=gray)
const getRiskFactorClass = (key: typeof riskFactors[number]['key'], patient: any) => {
  return patient[key] ? 'text-indigo-600 font-semibold' : 'text-gray-500'
}

// Helper for formatting date (assuming it exists in other files but is needed here)
const formatDate = (d: string | null) => {
  if (!d) return 'N/A'
  try {
    return new Date(d).toLocaleDateString('fr-FR')
  } catch {
    return d // Fallback if date is invalid
  }
}


// Initialize form when patient changes
watch(() => props.patient, (p) => {
  if (p) {
    Object.assign(formDemographics.value, {
      first_name: p.first_name || '',
      last_name: p.last_name || '',
      birth: p.birth || '',
      birth_place: p.birth_place || '',
      gender: p.gender || '',
      adresse: p.adresse || '',
      phone1: p.phone1 || '',
      phone2: p.phone2 || '',
      profession: p.profession || '',
      assurance: p.assurance || '',
      // Initialize NEW History Fields
      surgery_history: p.surgery_history || '',
      allergy: p.allergy || '',
      // Initialize NEW Risk Factors (ensure they are boolean)
      hypertension: !!p.hypertension,
      diabetes: !!p.diabetes,
      dyslipidemia: !!p.dyslipidemia,
      smoker: !!p.smoker,
      sedentarity: !!p.sedentarity,
      heredity: !!p.heredity,
    })
  }
}, { immediate: true })

const startEdit = () => isEditing.value = true

const cancelEdit = () => {
  isEditing.value = false
  // Re-init form from current patient
  if (props.patient) {
    Object.assign(formDemographics.value, {
      first_name: props.patient.first_name || '',
      last_name: props.patient.last_name || '',
      birth: props.patient.birth || '',
      birth_place: props.patient.birth_place || '',
      gender: props.patient.gender || '',
      adresse: props.patient.adresse || '',
      phone1: props.patient.phone1 || '',
      phone2: props.patient.phone2 || '',
      profession: props.patient.profession || '',
      assurance: props.patient.assurance || '',
      // Re-init NEW History Fields
      surgery_history: props.patient.surgery_history || '',
      allergy: props.patient.allergy || '',
      // Re-init NEW Risk Factors
      hypertension: !!props.patient.hypertension,
      diabetes: !!props.patient.diabetes,
      dyslipidemia: !!props.patient.dyslipidemia,
      smoker: !!props.patient.smoker,
      sedentarity: !!props.patient.sedentarity,
      heredity: !!props.patient.heredity,
    })
  }
}

const submitEdit = async () => {
  // Simple validation check, enhance as needed
  if (!formDemographics.value.first_name || !formDemographics.value.last_name) {
    alert('First Name and Last Name are required.')
    return
  }

  try {
    // Payload includes all demographic, history, and risk factor fields
    const payload = { ...formDemographics.value }

    // Assuming the updatePatient action handles the API call correctly
    // The parent component is responsible for refreshing patient data after this
    await patientStore.updatePatient(props.patient.id, payload)
    isEditing.value = false
  } catch (e) {
    console.error('Failed to update patient:', e)
    alert('Failed to save changes. Check console for details.')
  }
}
</script>

<template>
  <div v-if="patient">
    <div class="card mb-8">
      <h2 class="text-xl font-semibold mb-6 text-gray-800 flex justify-between items-center">
        Demographics
        <button v-if="!isEditing" @click="startEdit" class="btn-primary">
          <Icon icon="mdi:pencil" class="w-5 h-5" /> Edit
        </button>
      </h2>

      <form v-if="isEditing" @submit.prevent="submitEdit">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label for="first_name" class="block text-sm font-medium text-gray-700">First Name *</label>
            <input id="first_name" v-model="formDemographics.first_name" required class="input mt-1" />
          </div>
          <div>
            <label for="last_name" class="block text-sm font-medium text-gray-700">Last Name *</label>
            <input id="last_name" v-model="formDemographics.last_name" required class="input mt-1" />
          </div>
          <div>
            <label for="birth" class="block text-sm font-medium text-gray-700">Date of Birth</label>
            <input id="birth" type="date" v-model="formDemographics.birth" class="input mt-1" />
          </div>
          <div>
            <label for="gender" class="block text-sm font-medium text-gray-700">Gender</label>
            <select id="gender" v-model="formDemographics.gender" class="input mt-1">
              <option value="M">Male</option>
              <option value="F">Female</option>
              <option value="O">Other</option>
            </select>
          </div>
          <div class="md:col-span-2">
            <label for="surgery_history" class="block text-sm font-medium text-gray-700">Surgery History</label>
            <textarea id="surgery_history" v-model="formDemographics.surgery_history" rows="3" class="input mt-1" placeholder="Enter patient's surgery history"></textarea>
          </div>
          <div class="md:col-span-2">
            <label for="allergy" class="block text-sm font-medium text-gray-700">Allergy</label>
            <textarea id="allergy" v-model="formDemographics.allergy" rows="3" class="input mt-1" placeholder="Enter patient's known allergies"></textarea>
          </div>

          <div class="md:col-span-2 border-t pt-4">
            <p class="block text-sm font-medium text-gray-700 mb-3">Cardiovascular Risk Factors</p>
            <div class="flex flex-wrap gap-x-6 gap-y-3">
              <label v-for="risk in riskFactors" :key="risk.key" class="flex items-center space-x-2">
                <input type="checkbox" v-model="formDemographics[risk.key]" class="rounded text-indigo-600 focus:ring-indigo-500" />
                <span class="text-sm text-gray-700">{{ risk.label }}</span>
              </label>
            </div>
          </div>

          <div class="md:col-span-2 flex justify-end gap-3 pt-4 border-t">
            <button type="button" @click="cancelEdit" class="btn-secondary">Cancel</button>
            <button type="submit" class="btn-primary">
              <Icon icon="mdi:content-save" class="w-5 h-5" /> Save Changes
            </button>
          </div>
        </div>
      </form>

      <div v-else>
        <dl class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <div>
            <dt class="text-sm font-medium text-gray-500">Full Name</dt>
            <dd class="text-sm text-gray-900">{{ patient.first_name }} {{ patient.last_name }}</dd>
          </div>
          <div>
            <dt class="text-sm font-medium text-gray-500">Date of Birth</dt>
            <dd class="text-sm text-gray-900">{{ formatDate(patient.birth) }}</dd>
          </div>
          <div>
            <dt class="text-sm font-medium text-gray-500">Gender</dt>
            <dd class="text-sm text-gray-900">{{ patient.gender }}</dd>
          </div>
          </dl>

        <h3 class="text-lg font-semibold mt-8 mb-4 border-t pt-4 text-gray-800">Cardiovascular Risk Factors</h3>
        <div class="flex flex-wrap gap-x-6 gap-y-3">
          <span
            v-for="risk in riskFactors"
            :key="risk.label"
            class="text-sm"
            :class="getRiskFactorClass(risk.key, patient)"
          >
            {{ risk.label }}
          </span>
        </div>

        <h3 class="text-lg font-semibold mt-8 mb-4 border-t pt-4 text-gray-800">Patient History</h3>
        <dl class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <div>
            <dt class="text-sm font-medium text-gray-500">Surgery History</dt>
            <dd class="text-base text-gray-900 whitespace-pre-wrap">{{ patient.surgery_history || 'N/A' }}</dd>
          </div>
          <div>
            <dt class="text-sm font-medium text-gray-500">Allergy</dt>
            <dd class="text-base text-gray-900 whitespace-pre-wrap">{{ patient.allergy || 'N/A' }}</dd>
          </div>
        </dl>

      </div>
    </div>

    </div>
</template>

<style lang="css">
@import '../style.css';

/* Utility classes for consistency - assuming these are defined elsewhere or need to be here */
.card {
  @apply bg-white rounded-xl shadow-lg p-6 border border-gray-100;
}
.input {
  @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500;
}
.btn-primary {
  @apply bg-indigo-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition flex items-center gap-2;
}
.btn-secondary {
  @apply bg-gray-200 text-gray-700 px-5 py-2.5 rounded-lg font-medium hover:bg-gray-300 transition;
}
</style>
