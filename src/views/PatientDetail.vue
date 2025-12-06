<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePatientStore } from '../stores/patient'
import AppBar from '../components/AppBar.vue'
import DemographicsHistory from '../components/DemographicsHistory.vue'
import PatientSchedules from '../components/PatientSchedules.vue'
import OrdonnancesCertificates from '../components/OrdonnancesCertificates.vue'
import PatientConsultations from '../components/PatientConsultations.vue'
import PatientINR from '../components/PatientINR.vue'
import { Icon } from '@iconify/vue'

const route = useRoute()
const patientStore = usePatientStore()

const patient = ref(null)
const activeTab = ref('demographics')

const tabs = [
  { key: 'demographics', label: 'Demographics & History', icon: 'mdi:account-details' },
  { key: 'consultations', label: 'Consultations', icon: 'mdi:stethoscope' },
  { key: 'schedules', label: 'Appointments', icon: 'mdi:calendar-clock' },
  { key: 'inr', label: 'Suivi INR', icon: 'mdi:blood-bag' },
  { key: 'ordonnances', label: 'Prescriptions & Certificates', icon: 'mdi:file-document' }
]

const refreshPatient = async () => {
  const id = route.params.id as string
  if (id) {
    patient.value = await patientStore.getPatient(id)

    // --- DYNAMIC TITLE UPDATE ---
    if (patient.value) {
      document.title = `${patient.value.first_name} ${patient.value.last_name} | Kabinet`
    }
  }
}

watch(activeTab, async (newTab) => {
  if ((newTab === 'ordonnances' || newTab === 'inr') && patient.value) {
    await refreshPatient()
  }
})

onMounted(async () => {
  await refreshPatient()
})

// ... (Rest of your component logic remains unchanged: genderIcon, formatDate, getAge, etc.) ...
const genderIcon = computed(() => {
  if (!patient.value?.gender) return 'mdi:account-circle-outline'
  const g = patient.value.gender
  if (g === 'F' || g === 'FEMALE') return 'mdi:face-woman'
  if (g === 'M' || g === 'MALE') return 'mdi:face-man'
  return 'mdi:face-man-shimmer'
})

const genderColor = computed(() => {
  if (!patient.value?.gender) return 'text-gray-400'
  const g = patient.value.gender
  if (g === 'F' || g === 'FEMALE') return 'text-pink-500'
  if (g === 'M' || g === 'MALE') return 'text-blue-500'
  return 'text-purple-500'
})

const formatDate = (d: string) => {
  if (!d) return 'N/A'
  return new Date(d).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const getAge = (birthDate: string) => {
  if (!birthDate) return ''
  const today = new Date()
  const birth = new Date(birthDate)
  let age = today.getFullYear() - birth.getFullYear()
  const m = today.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--
  }
  return age
}
</script>

<template>
    <div class="min-h-screen bg-gray-50">
    <AppBar />

    <div class="bg-white border-b border-gray-100">
      <div class="container mx-auto px-6 py-3">
        <nav class="text-sm flex items-center text-gray-500">
          <router-link to="/patients" class="hover:text-cyan-600 transition">Patients</router-link>
          <Icon icon="mdi:chevron-right" class="w-4 h-4 mx-2" />
          <span class="font-medium text-gray-900">
            {{ patient ? `${patient.first_name} ${patient.last_name}` : 'Loading...' }}
          </span>
        </nav>
      </div>
    </div>

    <div class="container mx-auto px-6 py-8">
      <div v-if="!patient" class="flex justify-center py-20">
        <Icon icon="mdi:loading" class="w-10 h-10 animate-spin text-cyan-600" />
      </div>

      <div v-else>
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8">
          <div class="flex flex-col md:flex-row justify-between items-start gap-6">

            <div class="flex items-start gap-4">
              <div class="p-3 rounded-full bg-gray-50 border border-gray-100">
                <Icon :icon="genderIcon" class="w-12 h-12" :class="genderColor" />
              </div>
              <div>
                <h1 class="text-3xl font-bold text-gray-900 flex items-center gap-3 flex-wrap">
                  {{ patient.first_name }} {{ patient.last_name }}
                  <span v-if="patient.birth" class="text-xl font-normal text-gray-500 bg-gray-100 px-3 py-1 rounded-lg">
                    {{ getAge(patient.birth) }} ans
                  </span>
                </h1>

                <div v-if="patient.tags && patient.tags.length > 0" class="mt-3 flex flex-wrap gap-2">
                  <span
                    v-for="tag in patient.tags"
                    :key="tag.id"
                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-100"
                  >
                    #{{ tag.tag }}
                  </span>
                </div>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row gap-6 md:gap-12 text-gray-600 bg-gray-50/50 px-6 py-4 rounded-xl border border-gray-100/50">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-white rounded-lg shadow-sm text-pink-500">
                  <Icon icon="mdi:cake-variant" class="w-5 h-5" />
                </div>
                <div>
                  <p class="text-xs font-medium text-gray-400 uppercase tracking-wide">Date de naissance</p>
                  <p class="font-semibold text-gray-900">{{ formatDate(patient.birth) }}</p>
                </div>
              </div>

              <div v-if="patient.phone1" class="flex items-center gap-3">
                <div class="p-2 bg-white rounded-lg shadow-sm text-indigo-500">
                  <Icon icon="mdi:phone" class="w-5 h-5" />
                </div>
                <div>
                  <p class="text-xs font-medium text-gray-400 uppercase tracking-wide">Téléphone</p>
                  <p class="font-semibold text-gray-900">{{ patient.phone1 }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="border-b border-gray-200 mb-8">
          <nav class="flex gap-8 overflow-x-auto justify-center"> <button
              v-for="tab in tabs"
              :key="tab.key"
              @click="activeTab = tab.key"
              class="pb-4 px-2 border-b-2 font-medium text-sm flex items-center gap-2 transition duration-200 whitespace-nowrap"
              :class="activeTab === tab.key
                ? 'border-cyan-600 text-cyan-700'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'"
            >
              <Icon :icon="tab.icon" class="w-5 h-5" />
              {{ tab.label }}
            </button>
          </nav>
        </div>

        <transition
          enter-active-class="transition ease-out duration-200"
          enter-from-class="opacity-0 translate-y-1"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition ease-in duration-150"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 translate-y-1"
          mode="out-in"
        >

         <div v-if="activeTab === 'demographics'">
             <DemographicsHistory :patient="patient" @refresh-patient="refreshPatient" />
          </div>

          <div v-else-if="activeTab === 'consultations'">
             <PatientConsultations :patient="patient" @refresh-patient="refreshPatient" />
          </div>

          <div v-else-if="activeTab === 'schedules'">
             <PatientSchedules :patient="patient" :patient-id="patient.id" />
          </div>

          <div v-else-if="activeTab === 'inr'">
             <PatientINR :patient="patient" @refresh-patient="refreshPatient" />
          </div>

          <div v-else-if="activeTab === 'ordonnances'">
             <OrdonnancesCertificates :patient="patient" @refresh-patient="refreshPatient" />
          </div>
        </transition>

      </div>
    </div>
  </div>
</template>





<!-- <script setup lang="ts"> -->
<!-- import { ref, onMounted, watch, computed } from 'vue' -->
<!-- import { useRoute } from 'vue-router' -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import AppBar from '../components/AppBar.vue' -->
<!-- import DemographicsHistory from '../components/DemographicsHistory.vue' -->
<!-- import PatientSchedules from '../components/PatientSchedules.vue' -->
<!-- import OrdonnancesCertificates from '../components/OrdonnancesCertificates.vue' -->
<!-- import PatientConsultations from '../components/PatientConsultations.vue' -->
<!-- import PatientINR from '../components/PatientINR.vue' -->
<!-- import { Icon } from '@iconify/vue' -->

<!-- const route = useRoute() -->
<!-- const patientStore = usePatientStore() -->

<!-- const patient = ref(null) -->
<!-- const activeTab = ref('demographics') -->

<!-- const tabs = [ -->
  <!-- { key: 'demographics', label: 'Demographics & History', icon: 'mdi:account-details' }, -->
  <!-- { key: 'consultations', label: 'Consultations', icon: 'mdi:stethoscope' }, -->
  <!-- { key: 'schedules', label: 'Appointments', icon: 'mdi:calendar-clock' }, -->
  <!-- { key: 'inr', label: 'Suivi INR', icon: 'mdi:blood-bag' }, -->
  <!-- { key: 'ordonnances', label: 'Prescriptions & Certificates', icon: 'mdi:file-document' } -->
<!-- ] -->

<!-- const refreshPatient = async () => { -->
  <!-- const id = route.params.id as string -->
  <!-- if (id) { -->
    <!-- patient.value = await patientStore.getPatient(id) -->
  <!-- } -->
<!-- } -->

<!-- watch(activeTab, async (newTab) => { -->
  <!-- if ((newTab === 'ordonnances' || newTab === 'inr') && patient.value) { -->
    <!-- await refreshPatient() -->
  <!-- } -->
<!-- }) -->

<!-- onMounted(async () => { -->
  <!-- await refreshPatient() -->
<!-- }) -->

<!-- const genderIcon = computed(() => { -->
  <!-- if (!patient.value?.gender) return 'mdi:account-circle-outline' -->
  <!-- const g = patient.value.gender -->
  <!-- if (g === 'F' || g === 'FEMALE') return 'mdi:face-woman' -->
  <!-- if (g === 'M' || g === 'MALE') return 'mdi:face-man' -->
  <!-- return 'mdi:face-man-shimmer' -->
<!-- }) -->

<!-- const genderColor = computed(() => { -->
  <!-- if (!patient.value?.gender) return 'text-gray-400' -->
  <!-- const g = patient.value.gender -->
  <!-- if (g === 'F' || g === 'FEMALE') return 'text-pink-500' -->
  <!-- if (g === 'M' || g === 'MALE') return 'text-blue-500' -->
  <!-- return 'text-purple-500' -->
<!-- }) -->

<!-- const formatDate = (d: string) => { -->
  <!-- if (!d) return 'N/A' -->
  <!-- return new Date(d).toLocaleDateString('fr-FR', { -->
    <!-- year: 'numeric', -->
    <!-- month: 'long', -->
    <!-- day: 'numeric' -->
  <!-- }) -->
<!-- } -->

<!-- const getAge = (birthDate: string) => { -->
  <!-- if (!birthDate) return '' -->
  <!-- const today = new Date() -->
  <!-- const birth = new Date(birthDate) -->
  <!-- let age = today.getFullYear() - birth.getFullYear() -->
  <!-- const m = today.getMonth() - birth.getMonth() -->
  <!-- if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) { -->
    <!-- age-- -->
  <!-- } -->
  <!-- return age -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="min-h-screen bg-gray-50"> -->
    <!-- <AppBar /> -->

    <!-- <div class="bg-white border-b border-gray-100"> -->
      <!-- <div class="container mx-auto px-6 py-3"> -->
        <!-- <nav class="text-sm flex items-center text-gray-500"> -->
          <!-- <router-link to="/patients" class="hover:text-cyan-600 transition">Patients</router-link> -->
          <!-- <Icon icon="mdi:chevron-right" class="w-4 h-4 mx-2" /> -->
          <!-- <span class="font-medium text-gray-900"> -->
            <!-- {{ patient ? `${patient.first_name} ${patient.last_name}` : 'Loading...' }} -->
          <!-- </span> -->
        <!-- </nav> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- <div class="container mx-auto px-6 py-8"> -->
      <!-- <div v-if="!patient" class="flex justify-center py-20"> -->
        <!-- <Icon icon="mdi:loading" class="w-10 h-10 animate-spin text-cyan-600" /> -->
      <!-- </div> -->

      <!-- <div v-else> -->
        <!-- <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8"> -->
          <!-- <div class="flex flex-col md:flex-row justify-between items-start gap-6"> -->

            <!-- <div class="flex items-start gap-4"> -->
              <!-- <div class="p-3 rounded-full bg-gray-50 border border-gray-100"> -->
                <!-- <Icon :icon="genderIcon" class="w-12 h-12" :class="genderColor" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <h1 class="text-3xl font-bold text-gray-900 flex items-center gap-3 flex-wrap"> -->
                  <!-- {{ patient.first_name }} {{ patient.last_name }} -->
                  <!-- <span v-if="patient.birth" class="text-xl font-normal text-gray-500 bg-gray-100 px-3 py-1 rounded-lg"> -->
                    <!-- {{ getAge(patient.birth) }} ans -->
                  <!-- </span> -->
                <!-- </h1> -->

                <!-- <div v-if="patient.tags && patient.tags.length > 0" class="mt-3 flex flex-wrap gap-2"> -->
                  <!-- <span -->
                    <!-- v-for="tag in patient.tags" -->
                    <!-- :key="tag.id" -->
                    <!-- class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 text-cyan-700 border border-cyan-100" -->
                  <!-- > -->
                    <!-- #{{ tag.tag }} -->
                  <!-- </span> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex flex-col sm:flex-row gap-6 md:gap-12 text-gray-600 bg-gray-50/50 px-6 py-4 rounded-xl border border-gray-100/50"> -->
              <!-- <div class="flex items-center gap-3"> -->
                <!-- <div class="p-2 bg-white rounded-lg shadow-sm text-pink-500"> -->
                  <!-- <Icon icon="mdi:cake-variant" class="w-5 h-5" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <p class="text-xs font-medium text-gray-400 uppercase tracking-wide">Date de naissance</p> -->
                  <!-- <p class="font-semibold text-gray-900">{{ formatDate(patient.birth) }}</p> -->
                <!-- </div> -->
              <!-- </div> -->

              <!-- <div v-if="patient.phone1" class="flex items-center gap-3"> -->
                <!-- <div class="p-2 bg-white rounded-lg shadow-sm text-indigo-500"> -->
                  <!-- <Icon icon="mdi:phone" class="w-5 h-5" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <p class="text-xs font-medium text-gray-400 uppercase tracking-wide">Téléphone</p> -->
                  <!-- <p class="font-semibold text-gray-900">{{ patient.phone1 }}</p> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->

        <!-- <div class="border-b border-gray-200 mb-8"> -->
          <!-- <nav class="flex gap-8 overflow-x-auto justify-center"> <button -->
              <!-- v-for="tab in tabs" -->
              <!-- :key="tab.key" -->
              <!-- @click="activeTab = tab.key" -->
              <!-- class="pb-4 px-2 border-b-2 font-medium text-sm flex items-center gap-2 transition duration-200 whitespace-nowrap" -->
              <!-- :class="activeTab === tab.key -->
                <!-- ? 'border-cyan-600 text-cyan-700' -->
                <!-- : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'" -->
            <!-- > -->
              <!-- <Icon :icon="tab.icon" class="w-5 h-5" /> -->
              <!-- {{ tab.label }} -->
            <!-- </button> -->
          <!-- </nav> -->
        <!-- </div> -->

        <!-- <transition -->
          <!-- enter-active-class="transition ease-out duration-200" -->
          <!-- enter-from-class="opacity-0 translate-y-1" -->
          <!-- enter-to-class="opacity-100 translate-y-0" -->
          <!-- leave-active-class="transition ease-in duration-150" -->
          <!-- leave-from-class="opacity-100 translate-y-0" -->
          <!-- leave-to-class="opacity-0 translate-y-1" -->
          <!-- mode="out-in" -->
        <!-- > -->

         <!-- <div v-if="activeTab === 'demographics'"> -->
   <!-- <DemographicsHistory :patient="patient" @refresh-patient="refreshPatient" /> -->
<!-- </div> -->
                 <!-- <div v-else-if="activeTab === 'consultations'"> -->
             <!-- <PatientConsultations :patient="patient" @refresh-patient="refreshPatient" /> -->
          <!-- </div> -->

          <!-- <div v-else-if="activeTab === 'schedules'"> -->
             <!-- <PatientSchedules :patient="patient" :patient-id="patient.id" /> -->
          <!-- </div> -->

          <!-- <div v-else-if="activeTab === 'inr'"> -->
             <!-- <PatientINR :patient="patient" @refresh-patient="refreshPatient" /> -->
          <!-- </div> -->

          <!-- <div v-else-if="activeTab === 'ordonnances'"> -->
             <!-- <OrdonnancesCertificates :patient="patient" @refresh-patient="refreshPatient" /> -->
          <!-- </div> -->
        <!-- </transition> -->

      <!-- </div> -->
    <!-- </div> -->
  <!-- </div> -->
<!-- </template> -->

