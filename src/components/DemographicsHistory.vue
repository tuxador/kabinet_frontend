<script setup lang="ts">
import { ref, computed } from 'vue'  // Removed unused nextTick
import { usePatientStore } from '../stores/patient'
import type { Patient } from '../types/patient'  // Fixed: Import from types for consistency

const props = defineProps<{
  patient: Patient | null
}>()

const patientStore = usePatientStore()

const isEditingDemographics = ref(false)
const isEditingHistory = ref(false)

// Assume formDemographics ref is defined here (from your comment: unchanged)
// const formDemographics = ref({ name: '', dob: '', gender: '' })  // Example; adjust as needed

const isDemographicsValid = computed(() => {
  if (!props.patient || !formDemographics.value) return false  // Guard: formDemographics must exist
  return formDemographics.value.name && formDemographics.value.dob && formDemographics.value.gender
})

const saveDemographics = async () => {
  if (!props.patient || !isDemographicsValid.value) return
  // Map to backend fields (e.g., dob → birth)
  const updates = {
    ...formDemographics.value,
    birth: formDemographics.value.dob  // Fixed: Map dob to birth
  }
  delete updates.dob  // Remove frontend-only field
  await patientStore.updatePatient(props.patient.id, updates)
  isEditingDemographics.value = false
  // Reload patient if needed
}

const cancelDemographics = () => {
  if (!props.patient) return
  // Reset form to patient data (map birth → dob for display)
  formDemographics.value = {
    name: `${props.patient.first_name} ${props.patient.last_name}`,  // Fixed: Compute from first/last
    dob: props.patient.birth,  // Fixed: Use birth
    gender: props.patient.gender
  }
  isEditingDemographics.value = false
}

// History functions unchanged (assume they exist)
// ...

const formatDate = (isoString: string): string => {
  if (!isoString) return 'N/A'
  return new Date(isoString).toLocaleDateString('en-US')
}
</script>

<template>
  <div>
    <!-- Demographics Section -->
    <div class="mb-8">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-semibold">Demographics</h2>
        <button
          v-if="patient && !isEditingDemographics"
          @click="isEditingDemographics = true"
          class="px-3 py-1 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700 transition-colors"
        >
          Edit
        </button>
      </div>

      <!-- Edit Form (guard patient) -->
      <form v-if="patient && isEditingDemographics" @submit.prevent="saveDemographics" class="space-y-4">
        <!-- Form fields (map dob <-> birth as needed) -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input v-model="formDemographics.name" type="text" required class="w-full px-3 py-2 border border-gray-300 rounded-md" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
          <input v-model="formDemographics.dob" type="date" required class="w-full px-3 py-2 border border-gray-300 rounded-md" />
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Gender</label>
          <select v-model="formDemographics.gender" required class="w-full px-3 py-2 border border-gray-300 rounded-md">
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
          </select>
        </div>
        <div class="flex justify-end space-x-2">
          <button type="button" @click="cancelDemographics" class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md">Cancel</button>
          <button type="submit" :disabled="!isDemographicsValid" class="px-4 py-2 bg-indigo-600 text-white rounded-md">Save</button>
        </div>
      </form>

      <!-- View Mode (guard patient) -->
      <dl v-else-if="patient" class="space-y-3">  <!-- Fixed: v-else-if to avoid flash -->
        <div>
          <dt class="text-sm font-medium text-gray-500">Full Name</dt>
          <dd class="text-sm text-gray-900">{{ patient.first_name }} {{ patient.last_name }}</dd>  <!-- Fixed: Flat fields -->
        </div>
        <div>
          <dt class="text-sm font-medium text-gray-500">Date of Birth</dt>
          <dd class="text-sm text-gray-900">{{ formatDate(patient.birth) }}</dd>  <!-- Fixed: patient.birth (no demographics.dob) -->
        </div>
        <div>
          <dt class="text-sm font-medium text-gray-500">Gender</dt>
          <dd class="text-sm text-gray-900">{{ patient.gender }}</dd>
        </div>
        <!-- Add other fields as needed, e.g., birth_place, adresse -->
      </dl>
      <div v-else class="text-center py-4 text-gray-500">Loading demographics...</div>  <!-- Loading fallback -->
    </div>

    <!-- History Section (guard patient) -->
    <div v-if="patient">
      <!-- History list/form (unchanged, but ensure guards inside) -->
      <h2 class="text-xl font-semibold mb-4">Medical History</h2>
      <!-- ... existing history code ... -->
    </div>
    <div v-else class="text-center py-4 text-gray-500">Loading history...</div>
  </div>
</template>
