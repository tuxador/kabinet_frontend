<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePatientStore } from '../stores/patient'
import AppBar from '../components/AppBar.vue'
import DemographicsHistory from '../components/DemographicsHistory.vue'
import PatientSchedules from '../components/PatientSchedules.vue'
import OrdonnancesCertificates from '../components/OrdonnancesCertificates.vue'
import type { Patient } from '../stores/patient'

const route = useRoute()
const router = useRouter()
const patientStore = usePatientStore()
const activeTab = ref<'demographics' | 'schedules' | 'ordonnances'>('demographics')

const patientId = route.params.id as string
const patient = ref<Patient | null>(null)

onMounted(async () => {
  patient.value = await patientStore.getPatient(route.params.id as string)
  if (patient.value && !patientStore.patients.some(p => p.id === patient.value.id)) {
    patientStore.patients.push(patient.value)  // Add to store if missing
  }
})

</script>

<template>
  <div class="h-full">
    <AppBar />

    <!-- Breadcrumb -->
    <nav class="container mx-auto px-4 py-2 border-b border-gray-200 bg-white">
      <ol class="flex items-center space-x-2 text-sm text-gray-500">
        <li>
          <router-link to="/patients" class="hover:text-gray-700 font-medium transition-colors">
            Patients
          </router-link>
        </li>
        <li>
          <span class="px-1">/</span>
        </li>
        <li>
          <span class="text-gray-900 font-medium">{{ patient ? patient.first_name + ' ' + patient.last_name : 'Loading...' }}</span>
        </li>
      </ol>
    </nav>

    <main class="container mx-auto py-8 px-4">
      <div v-if="!patient" class="text-center py-12">
        <h1 class="text-2xl font-bold text-gray-900 mb-4">Patient Not Found</h1>
        <p class="text-gray-600 mb-6">The requested patient does not exist.</p>
        <router-link to="/" class="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
          Back to Appointments
        </router-link>
      </div>

      <div v-else class="mb-6 flex justify-between items-center">
        <div>
          <h1 class="text-3xl font-bold text-gray-900">{{ patient.first_name }} {{ patient.last_name }}</h1>
          <p class="text-gray-600 mt-2">Patient Details</p>
        </div>
        <router-link
          to="/"
          class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
        >
          Back to Appointments
        </router-link>
      </div>

      <!-- Tabs -->
      <div class="border-b border-gray-200">
        <nav class="-mb-px flex space-x-8">
          <button
            @click="activeTab = 'demographics'"
            :class="[
              'py-2 px-1 border-b-2 font-medium text-sm',
              activeTab === 'demographics'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Demographics & History
          </button>
          <button
            @click="activeTab = 'schedules'"
            :class="[
              'py-2 px-1 border-b-2 font-medium text-sm',
              activeTab === 'schedules'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Schedules
          </button>
          <button
            @click="activeTab = 'ordonnances'"
            :class="[
              'py-2 px-1 border-b-2 font-medium text-sm',
              activeTab === 'ordonnances'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            ]"
          >
            Ordonnances & Certificates
          </button>
        </nav>
      </div>

      <!-- Tab Content -->
      <div class="mt-6">
        <DemographicsHistory v-if="activeTab === 'demographics'" :patient="patient" />
        <PatientSchedules  v-else-if="activeTab === 'schedules'" v-if="patient" :patient-id="patient.id" :patient="patient" />
        <OrdonnancesCertificates v-else-if="activeTab === 'ordonnances'" :patient="patient" />
      </div>
    </main>
  </div>
</template>
