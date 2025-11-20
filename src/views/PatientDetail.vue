<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { usePatientStore } from '../stores/patient'
import AppBar from '../components/AppBar.vue'
import DemographicsHistory from '../components/DemographicsHistory.vue'
import PatientSchedules from '../components/PatientSchedules.vue'
import OrdonnancesCertificates from '../components/OrdonnancesCertificates.vue'
import { Icon } from '@iconify/vue'

const route = useRoute()
const patientStore = usePatientStore()

const patient = ref(null)
const activeTab = ref('demographics')

const tabs = [
  { key: 'demographics', label: 'Demographics & History', icon: 'mdi:account-details' },
  { key: 'schedules', label: 'Appointments', icon: 'mdi:calendar-clock' },
  { key: 'ordonnances', label: 'Prescriptions & Certificates', icon: 'mdi:file-document' }
]

watch(activeTab, async (newTab) => {
  if (newTab === 'ordonnances' && patient.value) {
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

        <div class="mb-6">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 class="text-3xl font-bold text-gray-900">
                {{ patient.first_name }} {{ patient.last_name }}
              </h1>

              <div v-if="patient.tags && patient.tags.length > 0" class="mt-3 flex flex-wrap gap-2">
                <span
                  v-for="tag in patient.tags"
                  :key="tag.id"
                  class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800 border border-indigo-200"
                >
                  <Icon icon="mdi:tag" class="w-3 h-3 mr-1 opacity-70" />
                  {{ tag.tag }}
                </span>
              </div>
            </div>
          </div>
        </div>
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
