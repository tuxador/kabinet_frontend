<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { usePatientStore } from '../stores/patient'
import type { Patient } from '../stores/patient'

const props = defineProps<{
  patient: Patient | null  // Fixed: Allow null
}>()

const patientStore = usePatientStore()

const isEditingDemographics = ref(false)
const isEditingHistory = ref(false)

// ... form refs unchanged

const isDemographicsValid = computed(() => {
  if (!props.patient) return false
  return formDemographics.value.name && formDemographics.value.dob && formDemographics.value.gender
})

const saveDemographics = async () => {
  if (!props.patient || !isDemographicsValid.value) return
  // ... unchanged
}

const cancelDemographics = () => {
  if (!props.patient) return
  // ... unchanged
}

// ... history functions unchanged

const formatDate = (isoString) => isoString ? new Date(isoString).toLocaleDateString('en-US') : 'N/A'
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

      <!-- Edit Form (only if patient) -->
      <form v-if="patient && isEditingDemographics" @submit.prevent="saveDemographics" class="space-y-4">
        <!-- ... form fields unchanged -->
      </form>

      <!-- View Mode (guard null) -->
      <dl v-else class="space-y-3">
        <div v-if="patient">
          <dt class="text-sm font-medium text-gray-500">Date of Birth</dt>
          <dd class="text-sm text-gray-900">{{ formatDate(patient.demographics.dob) }}</dd>
          <!-- ... other DL items with v-if="patient" -->
        </div>
        <div v-else>
          <p class="text-gray-500">Loading patient data...</p>
        </div>
      </dl>
    </div>

    <!-- History Section (guard null) -->
    <div v-if="patient">
      <!-- ... history list/form unchanged -->
    </div>
    <div v-else>
      <p class="text-gray-500">Loading history...</p>
    </div>
  </div>
</template>

