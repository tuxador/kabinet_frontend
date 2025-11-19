<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { usePatientStore } from '../stores/patient'
import AppBar from '../components/AppBar.vue'
import DemographicsHistory from '../components/DemographicsHistory.vue'
import PatientSchedules from '../components/PatientSchedules.vue'
import OrdonnancesCertificates from '../components/OrdonnancesCertificates.vue'
import { Icon } from '@iconify/vue' // Ensure Icon is imported if used

const route = useRoute()
const patientStore = usePatientStore()

const patient = ref(null)
const activeTab = ref('demographics')

// FIX 1: Define the tabs array in the script
const tabs = [
  { key: 'demographics', label: 'Demographics & History', icon: 'mdi:account-details' },
  { key: 'schedules', label: 'Appointments', icon: 'mdi:calendar-clock' },
  { key: 'ordonnances', label: 'Prescriptions & Certificates', icon: 'mdi:file-document' }
]

// Re-added watch logic (based on previous version)
watch(activeTab, async (newTab) => {
  if (newTab === 'ordonnances' && patient.value) {
    // Reload patient detailed data when switching to the ordonnances tab
    patient.value = await patientStore.getPatient(route.params.id as string)
  }
})

onMounted(async () => {
  patient.value = await patientStore.getPatient(route.params.id as string)
})
</script>

<template>
  <div class="min-h-screen bg-gray-50">
    <AppBar />

    <div class="bg-white border-b">
      <div class="container mx-auto px-6 py-3">
        <nav class="text-sm">
          <router-link to="/patients" class="text-indigo-600 hover:underline">Patients</router-link>
          <span class="mx-2 text-gray-500">/</span>
          <span class="font-medium text-gray-900">
            {{ patient ? `${patient.first_name} ${patient.last_name}` : 'Loading...' }}
          </span>
        </nav>
      </div>
    </div>

    <div class="container mx-auto px-6 py-8">
      <div v-if="!patient" class="text-center py-20 text-xl text-gray-600">
        Patient not found
      </div>

      <div v-else>
        <div class="border-b border-gray-200 mb-8">
          <nav class="flex space-x-8">
            <button
              v-for="tab in tabs"
              :key="tab.key"
              @click="activeTab = tab.key"
              class="py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition"
              :class="activeTab === tab.key
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'"
            >
              <Icon :icon="tab.icon" class="w-5 h-5" />
              {{ tab.label }}
            </button>
          </nav>
        </div>

        <DemographicsHistory v-if="activeTab === 'demographics'" :patient="patient" />

        <PatientSchedules
          v-else-if="activeTab === 'schedules'"
          :patient="patient"
          :patient-id="patient.id"
        />

        <OrdonnancesCertificates
          v-else-if="activeTab === 'ordonnances'"
          :patient="patient"
          @refresh-patient="patient = patientStore.getPatient(route.params.id as string)"
        />

      </div>
    </div>
  </div>
</template>
