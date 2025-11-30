<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePatientStore } from '../stores/patient'
import AppBar from '../components/AppBar.vue'
import DemographicsHistory from '../components/DemographicsHistory.vue'
import PatientSchedules from '../components/PatientSchedules.vue'
import OrdonnancesCertificates from '../components/OrdonnancesCertificates.vue'
import PatientConsultations from '../components/PatientConsultations.vue'
import { Icon } from '@iconify/vue'

const route = useRoute()
const patientStore = usePatientStore()

const patient = ref(null)
const activeTab = ref('demographics')

const tabs = [
  { key: 'demographics', label: 'Demographics & History', icon: 'mdi:account-details' },
  { key: 'consultations', label: 'Consultations', icon: 'mdi:stethoscope' },
  { key: 'schedules', label: 'Appointments', icon: 'mdi:calendar-clock' },
  { key: 'ordonnances', label: 'Prescriptions & Certificates', icon: 'mdi:file-document' }
]

// --- FIX: Dedicated Async Refresh Function ---
const refreshPatient = async () => {
  const id = route.params.id as string
  if (id) {
    // Await the promise so 'patient.value' gets the actual data, not the Promise object
    patient.value = await patientStore.getPatient(id)
  }
}

watch(activeTab, async (newTab) => {
  if (newTab === 'ordonnances' && patient.value) {
    await refreshPatient()
  }
})

onMounted(async () => {
  await refreshPatient()
})

// Gender Icon Logic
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

// Date Formatter
const formatDate = (d: string) => {
  if (!d) return 'N/A'
  return new Date(d).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

// Age Calculator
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
          <router-link to="/patients" class="hover:text-indigo-600 transition">Patients</router-link>
          <Icon icon="mdi:chevron-right" class="w-4 h-4 mx-2" />
          <span class="font-medium text-gray-900">
            {{ patient ? `${patient.first_name} ${patient.last_name}` : 'Loading...' }}
          </span>
        </nav>
      </div>
    </div>

    <div class="container mx-auto px-6 py-8">
      <div v-if="!patient" class="flex justify-center py-20">
        <Icon icon="mdi:loading" class="w-10 h-10 animate-spin text-indigo-600" />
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
                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100"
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

               <div v-if="patient.phone2" class="flex items-center gap-3">
                <div class="p-2 bg-white rounded-lg shadow-sm text-teal-500">
                  <Icon icon="mdi:cellphone" class="w-5 h-5" />
                </div>
                <div>
                  <p class="text-xs font-medium text-gray-400 uppercase tracking-wide">Mobile / Autre</p>
                  <p class="font-semibold text-gray-900">{{ patient.phone2 }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="border-b border-gray-200 mb-8">
          <nav class="flex gap-6 overflow-x-auto">
            <button
              v-for="tab in tabs"
              :key="tab.key"
              @click="activeTab = tab.key"
              class="pb-4 px-2 border-b-2 font-medium text-sm flex items-center gap-2 transition duration-200 whitespace-nowrap"
              :class="activeTab === tab.key
                ? 'border-indigo-600 text-indigo-600'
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
             <DemographicsHistory :patient="patient" />
          </div>

          <div v-else-if="activeTab === 'consultations'">
             <PatientConsultations
               :patient="patient"
               @refresh-patient="refreshPatient"
             />
          </div>

          <div v-else-if="activeTab === 'schedules'">
             <PatientSchedules :patient="patient" :patient-id="patient.id" />
          </div>

          <div v-else-if="activeTab === 'ordonnances'">
             <OrdonnancesCertificates
               :patient="patient"
               @refresh-patient="refreshPatient"
             />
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
  <!-- { key: 'ordonnances', label: 'Prescriptions & Certificates', icon: 'mdi:file-document' }, -->
  <!-- { key: 'inr', label: 'INR Monitoring', icon: 'mdi:chart-line' } -->
<!-- ] -->

<!-- watch(activeTab, async (newTab) => { -->
  <!-- if (newTab === 'ordonnances' && patient.value) { -->
    <!-- patient.value = await patientStore.getPatient(route.params.id as string) -->
  <!-- } -->
<!-- }) -->

<!-- onMounted(async () => { -->
  <!-- patient.value = await patientStore.getPatient(route.params.id as string) -->
<!-- }) -->

<!-- // Gender Icon Logic -->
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

<!-- // Date Formatter -->
<!-- const formatDate = (d: string) => { -->
  <!-- if (!d) return 'N/A' -->
  <!-- return new Date(d).toLocaleDateString('fr-FR', { -->
    <!-- year: 'numeric', -->
    <!-- month: 'long', -->
    <!-- day: 'numeric' -->
  <!-- }) -->
<!-- } -->

<!-- // Age Calculator -->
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
          <!-- <router-link to="/patients" class="hover:text-indigo-600 transition">Patients</router-link> -->
          <!-- <Icon icon="mdi:chevron-right" class="w-4 h-4 mx-2" /> -->
          <!-- <span class="font-medium text-gray-900"> -->
            <!-- {{ patient ? `${patient.first_name} ${patient.last_name}` : 'Loading...' }} -->
          <!-- </span> -->
        <!-- </nav> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- <div class="container mx-auto px-6 py-8"> -->
      <!-- <div v-if="!patient" class="flex justify-center py-20"> -->
        <!-- <Icon icon="mdi:loading" class="w-10 h-10 animate-spin text-indigo-600" /> -->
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
                    <!-- class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100" -->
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

               <!-- <div v-if="patient.phone2" class="flex items-center gap-3"> -->
                <!-- <div class="p-2 bg-white rounded-lg shadow-sm text-teal-500"> -->
                  <!-- <Icon icon="mdi:cellphone" class="w-5 h-5" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <p class="text-xs font-medium text-gray-400 uppercase tracking-wide">Mobile / Autre</p> -->
                  <!-- <p class="font-semibold text-gray-900">{{ patient.phone2 }}</p> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->

        <!-- <div class="border-b border-gray-200 mb-8"> -->

<!-- <nav class="flex justify-center gap-8 py-4 border-b border-gray-200 bg-white -mx-6 px-6 overflow-x-auto"> -->
  <!-- <button -->
    <!-- v-for="tab in tabs" -->
    <!-- :key="tab.key" -->
    <!-- @click="activeTab = tab.key" -->
    <!-- class="flex items-center gap-2.5 px-4 py-3 text-sm font-medium transition-all duration-200 rounded-lg whitespace-nowrap" -->
    <!-- :class="[ -->
      <!-- activeTab === tab.key -->
        <!-- ? 'text-cyan-700 bg-cyan-50 border border-cyan-200 shadow-sm' -->
        <!-- : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50' -->
    <!-- ]" -->
  <!-- > -->
    <!-- <Icon :icon="tab.icon" class="w-5 h-5" /> -->
    <!-- {{ tab.label }} -->
  <!-- </button> -->
<!-- </nav> -->

          <!-- <nav class="flex gap-6 overflow-x-auto"> -->
            <!-- <button -->
              <!-- v-for="tab in tabs" -->
              <!-- :key="tab.key" -->
              <!-- @click="activeTab = tab.key" -->
              <!-- class="pb-4 px-2 border-b-2 font-medium text-sm flex items-center gap-2 transition duration-200 whitespace-nowrap" -->
              <!-- :class="activeTab === tab.key -->
                <!-- ? 'border-indigo-600 text-indigo-600' -->
                <!-- : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'" -->
            <!-- > -->
              <!-- <Icon :icon="tab.icon" class="w-5 h-5" /> -->
              <!-- {{ tab.label }} -->
            <!-- </button> -->
          <!-- </nav> -->
        <!-- </div> -->

<!-- Clean, elegant underlined tabs – centered -->
<!-- <div class="border-b border-gray-200"> -->
  <!-- <nav class="flex justify-center gap-10 -mb-px py-2 overflow-x-auto"> -->
    <!-- <button -->
      <!-- v-for="tab in tabs" -->
      <!-- :key="tab.key" -->
      <!-- @click="activeTab = tab.key" -->
      <!-- class="group inline-flex items-center gap-2.5 px-1 py-3 text-sm font-medium transition-all duration-300 whitespace-nowrap" -->
      <!-- :class="[ -->
        <!-- activeTab === tab.key -->
          <!-- ? 'text-cyan-700 border-b-3 border-cyan-600' -->
          <!-- : 'text-gray-500 hover:text-gray-700 border-b-3 border-transparent' -->
      <!-- ]" -->
    <!-- > -->
      <!-- <Icon -->
        <!-- :icon="tab.icon" -->
        <!-- class="w-5 h-5 transition-colors duration-300" -->
        <!-- :class="activeTab === tab.key ? 'text-cyan-700' : 'text-gray-400 group-hover:text-gray-600'" -->
      <!-- /> -->
      <!-- <span>{{ tab.label }}</span> -->
    <!-- </button> -->
  <!-- </nav> -->
<!-- </div> -->

<!-- <div class="mt-8 px-2"> -->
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
             <!-- <DemographicsHistory :patient="patient" /> -->
          <!-- </div> -->

          <!-- <div v-else-if="activeTab === 'consultations'"> -->
             <!-- <PatientConsultations :patient="patient" @refresh-patient="patient = patientStore.getPatient(route.params.id as string)" /> -->
          <!-- </div> -->

          <!-- <div v-else-if="activeTab === 'schedules'"> -->
             <!-- <PatientSchedules :patient="patient" :patient-id="patient.id" /> -->
          <!-- </div> -->

          <!-- <div v-else-if="activeTab === 'ordonnances'"> -->
             <!-- <OrdonnancesCertificates :patient="patient" @refresh-patient="patient = patientStore.getPatient(route.params.id as string)" /> -->

          <!-- </div> -->
          <!-- <div v-else-if="activeTab === 'inr'"> -->
              <!-- <PatientINR :patient="patient" /> -->
          <!-- </div> -->
        <!-- </transition> -->

      <!-- </div> -->
      <!-- </div> -->
    <!-- </div> -->
  <!-- </div> -->
<!-- </template> -->





<!-- <script setup lang="ts"> -->
<!-- import { ref, onMounted, watch, computed } from 'vue' -->
<!-- import { useRoute } from 'vue-router' -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import AppBar from '../components/AppBar.vue' -->
<!-- import DemographicsHistory from '../components/DemographicsHistory.vue' -->
<!-- import PatientSchedules from '../components/PatientSchedules.vue' -->
<!-- import OrdonnancesCertificates from '../components/OrdonnancesCertificates.vue' -->
<!-- import PatientConsultations from '../components/PatientConsultations.vue' -->
<!-- import { Icon } from '@iconify/vue' -->

<!-- const route = useRoute() -->
<!-- const patientStore = usePatientStore() -->

<!-- const patient = ref(null) -->
<!-- const activeTab = ref('demographics') -->

<!-- const tabs = [ -->
  <!-- { key: 'demographics', label: 'Demographics & History', icon: 'mdi:account-details' }, -->
  <!-- { key: 'schedules', label: 'Appointments', icon: 'mdi:calendar-clock' }, -->
  <!-- { key: 'consultations', label: 'Consultations', icon: 'mdi:stethoscope' }, -->
  <!-- { key: 'ordonnances', label: 'Prescriptions & Certificates', icon: 'mdi:file-document' } -->
<!-- ] -->

<!-- watch(activeTab, async (newTab) => { -->
  <!-- if (newTab === 'ordonnances' && patient.value) { -->
    <!-- patient.value = await patientStore.getPatient(route.params.id as string) -->
  <!-- } -->
<!-- }) -->

<!-- onMounted(async () => { -->
  <!-- patient.value = await patientStore.getPatient(route.params.id as string) -->
<!-- }) -->

<!-- // Gender Icon Logic -->
<!-- const genderIcon = computed(() => { -->
  <!-- if (!patient.value?.gender) return 'mdi:account-circle-outline' -->
  <!-- const g = patient.value.gender -->
  <!-- if (g === 'F' || g === 'FEMALE') return 'mdi:face-woman' -->
  <!-- if (g === 'M' || g === 'MALE') return 'mdi:face-man' -->
  <!-- return 'mdi:face-man-shimmer' // 'O' or other -->
<!-- }) -->

<!-- const genderColor = computed(() => { -->
  <!-- if (!patient.value?.gender) return 'text-gray-400' -->
  <!-- const g = patient.value.gender -->
  <!-- if (g === 'F' || g === 'FEMALE') return 'text-pink-500' -->
  <!-- if (g === 'M' || g === 'MALE') return 'text-blue-500' -->
  <!-- return 'text-purple-500' -->
<!-- }) -->

<!-- // Date Formatter -->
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
          <!-- <router-link to="/patients" class="hover:text-indigo-600 transition">Patients</router-link> -->
          <!-- <Icon icon="mdi:chevron-right" class="w-4 h-4 mx-2" /> -->
          <!-- <span class="font-medium text-gray-900"> -->
            <!-- {{ patient ? `${patient.first_name} ${patient.last_name}` : 'Loading...' }} -->
          <!-- </span> -->
        <!-- </nav> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- <div class="container mx-auto px-6 py-8"> -->
      <!-- <div v-if="!patient" class="flex justify-center py-20"> -->
        <!-- <Icon icon="mdi:loading" class="w-10 h-10 animate-spin text-indigo-600" /> -->
      <!-- </div> -->

      <!-- <div v-else> -->
        <!-- <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8"> -->
          <!-- <div class="flex flex-col md:flex-row justify-between items-start gap-6"> -->

            <!-- <div class="flex items-start gap-4"> -->
              <!-- <div class="p-3 rounded-full bg-gray-50 border border-gray-100"> -->
                <!-- <Icon :icon="genderIcon" class="w-12 h-12" :class="genderColor" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <h1 class="text-3xl font-bold text-gray-900 flex items-center gap-3"> -->
                  <!-- {{ patient.first_name }} {{ patient.last_name }} -->
                <!-- </h1> -->
                <!-- <div v-if="patient.tags && patient.tags.length > 0" class="mt-2 flex flex-wrap gap-2"> -->
                  <!-- <span -->
                    <!-- v-for="tag in patient.tags" -->
                    <!-- :key="tag.id" -->
                    <!-- class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700" -->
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
                  <!-- <p class="font-semibold text-gray-900"> -->
                    <!-- {{ formatDate(patient.birth) }} -->
                    <!-- <span class="text-indigo-600 ml-1">({{ getAge(patient.birth) }} ans)</span> -->
                  <!-- </p> -->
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

               <!-- <div v-if="patient.phone2" class="flex items-center gap-3"> -->
                <!-- <div class="p-2 bg-white rounded-lg shadow-sm text-teal-500"> -->
                  <!-- <Icon icon="mdi:cellphone" class="w-5 h-5" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <p class="text-xs font-medium text-gray-400 uppercase tracking-wide">Mobile / Autre</p> -->
                  <!-- <p class="font-semibold text-gray-900">{{ patient.phone2 }}</p> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
<!-- <nav class="flex gap-6 overflow-x-auto"> <button -->
              <!-- v-for="tab in tabs" -->
              <!-- :key="tab.key" -->
              <!-- @click="activeTab = tab.key" -->
              <!-- class="pb-4 px-2 border-b-2 font-medium text-sm flex items-center gap-2 transition duration-200 whitespace-nowrap" -->
              <!-- :class="activeTab === tab.key -->
                <!-- ? 'border-indigo-600 text-indigo-600' -->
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
             <!-- <DemographicsHistory :patient="patient" /> -->
          <!-- </div> -->

          <!-- <div v-else-if="activeTab === 'consultations'"> <PatientConsultations :patient="patient" @refresh-patient="patient = patientStore.getPatient(route.params.id as string)" /> -->
          <!-- </div> -->

          <!-- <div v-else-if="activeTab === 'schedules'"> -->
             <!-- <PatientSchedules :patient="patient" :patient-id="patient.id" /> -->
          <!-- </div> -->

          <!-- <div v-else-if="activeTab === 'ordonnances'"> -->
             <!-- <OrdonnancesCertificates :patient="patient" @refresh-patient="patient = patientStore.getPatient(route.params.id as string)" /> -->
          <!-- </div> -->
        <!-- </transition> -->

          <!-- </div> -->
          <!-- </div> -->
        <!-- </template> -->

