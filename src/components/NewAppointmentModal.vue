<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'
import { Icon } from '@iconify/vue'
import { toast } from 'vue3-toastify' // Ensure you use toast

const props = defineProps<{
  visible: boolean,
  editAppointment?: any // <--- ADD THIS PROP
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'added'): void
}>()

const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()

const today = new Date().toISOString().split('T')[0]

// Autocomplete State
const patientSearch = ref('')
const showSuggestions = ref(false)
const selectedPatientName = ref('')

const form = ref({
  patient_id: '' as string,
  date: today,
  time: new Date().toTimeString().slice(0,5),
  consultation: true,
  EKG: false,
  echography: false,
  ABPM: false,
  Holter: false,
  tsa: false,
  mi: false,
  stress_test: false,
  emergency: false,
  paid: 0
})

onMounted(() => {
  if (patientStore.patients.length === 0) {
    patientStore.loadPatients(1, 100)
  }
})

const filteredPatients = computed(() => {
  const query = patientSearch.value.toLowerCase()
  if (!query) return []
  return patientStore.patients.filter(p =>
    `${p.first_name} ${p.last_name}`.toLowerCase().includes(query)
  ).slice(0, 5)
})

const selectPatient = (patient: any) => {
  form.value.patient_id = patient.id
  selectedPatientName.value = `${patient.first_name} ${patient.last_name}`
  patientSearch.value = ''
  showSuggestions.value = false
}

const clearSelection = () => {
  form.value.patient_id = ''
  selectedPatientName.value = ''
  patientSearch.value = ''
}

const isFormValid = computed(() => {
  return form.value.patient_id && form.value.date && form.value.time
})

// --- WATCHER FOR EDIT MODE ---
watch(() => props.visible, (val) => {
  if (val) {
    if (props.editAppointment) {
      // EDIT MODE
      const appt = props.editAppointment
      const dt = new Date(appt.appointment_datetime)

      form.value = {
        patient_id: appt.patient_id,
        date: dt.toISOString().split('T')[0],
        time: dt.toTimeString().slice(0, 5),
        consultation: appt.consultation,
        EKG: appt.EKG,
        echography: appt.echography,
        ABPM: appt.ABPM,
        Holter: appt.Holter,
        tsa: appt.tsa || false,
        mi: appt.mi || false,
        stress_test: appt.stress_test,
        emergency: appt.emergency,
        paid: appt.paid
      }

      // Set patient name for UI
      if (appt.patient) {
        selectedPatientName.value = `${appt.patient.first_name} ${appt.patient.last_name}`
      } else {
        // Fallback if patient object is missing (should be fixed by backend change)
        const p = patientStore.patients.find(p => p.id === appt.patient_id)
        if (p) selectedPatientName.value = `${p.first_name} ${p.last_name}`
      }
    } else {
      // CREATE MODE: Reset
      clearSelection()
      form.value = {
        patient_id: '',
        date: today,
        time: new Date().toTimeString().slice(0,5),
        consultation: true,
        EKG: false,
        echography: false,
        ABPM: false,
        Holter: false,
        stress_test: false,
        emergency: false,
        paid: 0
      }
    }
  }
})

const close = () => emit('close')

const submitForm = async () => {
  if (!isFormValid.value) return

  const datetime = `${form.value.date}T${form.value.time}:00`

  const payload = {
    patient_id: form.value.patient_id,
    appointment_datetime: datetime,
    emergency: form.value.emergency,
    consultation: form.value.consultation,
    EKG: form.value.EKG,
    echography: form.value.echography,
    ABPM: form.value.ABPM,
    Holter: form.value.Holter,
    stress_test: form.value.stress_test,
    paid: form.value.paid,
  }

  try {
    if (props.editAppointment) {
      // Update existing
      await appointmentStore.updateAppointment(props.editAppointment.id, payload)
      toast.success('Rendez-vous modifié !')
    } else {
      // Create new
      await appointmentStore.addAppointment(payload)
      toast.success('Rendez-vous ajouté !')
    }
    emit('added')
    close()
  } catch (err) {
    toast.error('Erreur lors de la sauvegarde')
    console.error(err)
  }
}
</script>

<template>
  <Teleport to="body">
    <div v-if="visible" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="close">
      <div class="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto flex flex-col">

        <div class="sticky top-0 bg-white border-b p-5 flex justify-between items-center z-20">
          <div>
            <h2 class="text-2xl font-bold text-gray-800">
              {{ editAppointment ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous' }}
            </h2>
            <p class="text-sm text-gray-500">
              {{ editAppointment ? 'Mettre à jour les informations' : 'Planifier une visite' }}
            </p>
          </div>
          <button @click="close" class="text-gray-400 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-50">
            <Icon icon="mdi:close" class="w-6 h-6" />
          </button>
        </div>

        <form @submit.prevent="submitForm" class="p-6 space-y-6">
           <div class="relative">
            <label class="block text-sm font-semibold text-gray-700 mb-2">Patient *</label>

            <div v-if="form.patient_id" class="flex items-center justify-between p-3 border border-green-300 bg-green-50 rounded-lg">
              <div class="flex items-center gap-2 text-green-800 font-medium">
                <Icon icon="mdi:account-check" class="w-5 h-5" />
                {{ selectedPatientName }}
              </div>
              <button type="button" @click="clearSelection" class="text-green-600 hover:text-green-800 text-sm font-semibold">
                Change
              </button>
            </div>

            <div v-else class="relative">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Icon icon="mdi:magnifying-glass" class="text-gray-400 w-5 h-5" />
              </div>
              <input
                v-model="patientSearch"
                @focus="showSuggestions = true"
                type="text"
                placeholder="Search patient by name..."
                class="w-full pl-10 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
              />

              <div v-if="showSuggestions && patientSearch" class="absolute z-30 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                <div v-if="filteredPatients.length === 0" class="p-3 text-sm text-gray-500 text-center">
                  No patients found.
                </div>
                <button
                  v-for="p in filteredPatients"
                  :key="p.id"
                  type="button"
                  @click="selectPatient(p)"
                  class="w-full text-left px-4 py-3 hover:bg-indigo-50 flex justify-between items-center group transition-colors"
                >
                  <span class="font-medium text-gray-800 group-hover:text-indigo-700">
                    {{ p.first_name }} {{ p.last_name }}
                  </span>
                  <span class="text-xs text-gray-400 group-hover:text-indigo-500">
                    {{ new Date(p.birth).getFullYear() }}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-2">Date *</label>
              <input v-model="form.date" type="date" required class="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-indigo-500" />
            </div>
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-2">Time *</label>
              <input v-model="form.time" type="time" required class="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-indigo-500" />
            </div>
          </div>

<div class="bg-gray-50 p-4 rounded-xl border border-gray-200">
    <p class="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">Examination Type</p>
    <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
      <label class="flex items-center space-x-3 cursor-pointer"><input v-model="form.consultation" type="checkbox" class="w-5 h-5 text-indigo-600 rounded" /> <span>Consultation</span></label>
      <label class="flex items-center space-x-3 cursor-pointer"><input v-model="form.EKG" type="checkbox" class="w-5 h-5 text-indigo-600 rounded" /> <span>ECG</span></label>
      <label class="flex items-center space-x-3 cursor-pointer"><input v-model="form.echography" type="checkbox" class="w-5 h-5 text-indigo-600 rounded" /> <span>Echography</span></label>

      <label class="flex items-center space-x-3 cursor-pointer"><input v-model="form.tsa" type="checkbox" class="w-5 h-5 text-purple-600 rounded" /> <span>Echo TSA</span></label>
      <label class="flex items-center space-x-3 cursor-pointer"><input v-model="form.mi" type="checkbox" class="w-5 h-5 text-orange-600 rounded" /> <span>Echo MI</span></label>

      <label class="flex items-center space-x-3 cursor-pointer"><input v-model="form.ABPM" type="checkbox" class="w-5 h-5 text-indigo-600 rounded" /> <span>ABPM</span></label>
      <label class="flex items-center space-x-3 cursor-pointer"><input v-model="form.Holter" type="checkbox" class="w-5 h-5 text-indigo-600 rounded" /> <span>Holter</span></label>
      <label class="flex items-center space-x-3 cursor-pointer"><input v-model="form.stress_test" type="checkbox" class="w-5 h-5 text-indigo-600 rounded" /> <span>Stress Test</span></label>
    </div>
    </div>



          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div>
                <label class="flex items-center space-x-3 p-3 border border-red-200 bg-red-50 rounded-lg cursor-pointer">
                  <input v-model="form.emergency" type="checkbox" class="w-5 h-5 text-red-600 rounded" />
                  <span class="text-red-700 font-bold">Urgent</span>
                </label>
             </div>
             <div>
               <label class="block text-sm font-semibold text-gray-700 mb-2">Paid Amount</label>
               <input v-model.number="form.paid" type="number" class="w-full px-4 py-2.5 border border-gray-300 rounded-lg" />
             </div>
          </div>

          <div class="flex justify-end gap-4 pt-6 border-t mt-4">
            <button type="button" @click="close" class="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg">Cancel</button>
            <button type="submit" class="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 shadow-md">
              {{ editAppointment ? 'Update' : 'Confirm' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>


<!-- <script setup lang="ts"> -->
<!-- import { ref, computed, watch, onMounted, nextTick } from 'vue' -->
<!-- import { useAppointmentStore } from '../stores/appointment' -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import { toast } from 'vue3-toastify'; -->
<!-- import { Icon } from '@iconify/vue' -->



<!-- const props = defineProps<{ -->
  <!-- visible: boolean, -->
  <!-- editAppointment?: any // <--- ADD THIS PROP -->
<!-- }>() -->

<!-- const emit = defineEmits<{ -->
  <!-- (e: 'close'): void -->
  <!-- (e: 'added'): void -->
<!-- }>() -->

<!-- const appointmentStore = useAppointmentStore() -->
<!-- const patientStore = usePatientStore() -->

<!-- const today = new Date().toISOString().split('T')[0] -->

<!-- // Autocomplete State -->
<!-- const patientSearch = ref('') -->
<!-- const showSuggestions = ref(false) -->
<!-- const selectedPatientName = ref('') -->

<!-- const form = ref({ -->
  <!-- patient_id: '' as string, -->
  <!-- date: today, -->
  <!-- time: new Date().toTimeString().slice(0,5), -->
  <!-- consultation: true, -->
  <!-- EKG: false, -->
  <!-- echography: false, -->
  <!-- ABPM: false, -->
  <!-- Holter: false, -->
  <!-- stress_test: false, -->
  <!-- emergency: false, -->
  <!-- paid: 0 -->
<!-- }) -->

<!-- onMounted(() => { -->
  <!-- if (patientStore.patients.length === 0) { -->
    <!-- patientStore.loadPatients(1, 100) -->
  <!-- } -->
<!-- }) -->

<!-- // Filtered Patients for Autocomplete -->
<!-- const filteredPatients = computed(() => { -->
  <!-- const query = patientSearch.value.toLowerCase() -->
  <!-- if (!query) return [] -->
  <!-- return patientStore.patients.filter(p => -->
    <!-- `${p.first_name} ${p.last_name}`.toLowerCase().includes(query) -->
  <!-- ).slice(0, 5) // Limit suggestions -->
<!-- }) -->

<!-- const selectPatient = (patient: any) => { -->
  <!-- form.value.patient_id = patient.id -->
  <!-- selectedPatientName.value = `${patient.first_name} ${patient.last_name}` -->
  <!-- patientSearch.value = '' // Clear search but keep selection shown -->
  <!-- showSuggestions.value = false -->
<!-- } -->

<!-- const clearSelection = () => { -->
  <!-- form.value.patient_id = '' -->
  <!-- selectedPatientName.value = '' -->
  <!-- patientSearch.value = '' -->
<!-- } -->

<!-- const isFormValid = computed(() => { -->
  <!-- return form.value.patient_id && form.value.date && form.value.time -->
<!-- }) -->

<!-- watch(() => props.visible, (val) => { -->
  <!-- if (val) { -->
    <!-- // Reset form fully -->
    <!-- clearSelection() -->
    <!-- form.value = { -->
      <!-- patient_id: '', -->
      <!-- date: today, -->
      <!-- time: new Date().toTimeString().slice(0,5), -->
      <!-- consultation: true, -->
      <!-- EKG: false, -->
      <!-- echography: false, -->
      <!-- ABPM: false, -->
      <!-- Holter: false, -->
      <!-- stress_test: false, -->
      <!-- emergency: false, -->
      <!-- paid: 0 -->
    <!-- } -->
  <!-- } -->
<!-- }) -->

<!-- const close = () => emit('close') -->

<!-- const submitForm = async () => { -->
  <!-- if (!isFormValid.value) return -->

  <!-- const datetime = `${form.value.date}T${form.value.time}:00` -->

  <!-- const payload = { -->
    <!-- patient_id: form.value.patient_id, -->
    <!-- appointment_datetime: datetime, -->
    <!-- emergency: form.value.emergency, -->
    <!-- consultation: form.value.consultation, -->
    <!-- EKG: form.value.EKG, -->
    <!-- echography: form.value.echography, -->
    <!-- ABPM: form.value.ABPM, -->
    <!-- Holter: form.value.Holter, -->
    <!-- stress_test: form.value.stress_test, -->
    <!-- paid: form.value.paid, -->
  <!-- } -->

<!-- try { -->
    <!-- await appointmentStore.addAppointment(payload) -->
    <!-- emit('added') -->
    <!-- close() -->
    <!-- // REPLACED: alert('Appointment added successfully!') -->
    <!-- toast.success('Rendez-vous ajouté avec succès !') -->
  <!-- } catch (err) { -->
    <!-- console.error(err) -->
    <!-- // REPLACED: alert('Failed to add appointment') -->
    <!-- toast.error("Erreur lors de l'ajout du rendez-vous.") -->
  <!-- } -->


  <!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <Teleport to="body"> -->
    <!-- <div v-if="visible" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="close"> -->
      <!-- <div class="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto flex flex-col"> -->

        <!-- <div class="sticky top-0 bg-white border-b p-5 flex justify-between items-center z-20"> -->
          <!-- <div> -->
            <!-- <h2 class="text-2xl font-bold text-gray-800">New Appointment</h2> -->
            <!-- <p class="text-sm text-gray-500">Schedule a visit for a patient</p> -->
          <!-- </div> -->
          <!-- <button @click="close" class="text-gray-400 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-50"> -->
            <!-- <Icon icon="mdi:close" class="w-6 h-6" /> -->
          <!-- </button> -->
        <!-- </div> -->

        <!-- <form @submit.prevent="submitForm" class="p-6 space-y-6"> -->

          <!-- <div class="relative"> -->
            <!-- <label class="block text-sm font-semibold text-gray-700 mb-2">Patient *</label> -->

            <!-- <div v-if="form.patient_id" class="flex items-center justify-between p-3 border border-green-300 bg-green-50 rounded-lg"> -->
              <!-- <div class="flex items-center gap-2 text-green-800 font-medium"> -->
                <!-- <Icon icon="mdi:account-check" class="w-5 h-5" /> -->
                <!-- {{ selectedPatientName }} -->
              <!-- </div> -->
              <!-- <button type="button" @click="clearSelection" class="text-green-600 hover:text-green-800 text-sm font-semibold"> -->
                <!-- Change -->
              <!-- </button> -->
            <!-- </div> -->

            <!-- <div v-else class="relative"> -->
              <!-- <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"> -->
                <!-- <Icon icon="mdi:magnifying-glass" class="text-gray-400 w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <input -->
                <!-- v-model="patientSearch" -->
                <!-- @focus="showSuggestions = true" -->
                <!-- type="text" -->
                <!-- placeholder="Search patient by name..." -->
                <!-- class="w-full pl-10 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all" -->
              <!-- /> -->

              <!-- <div v-if="showSuggestions && patientSearch" class="absolute z-30 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto"> -->
                <!-- <div v-if="filteredPatients.length === 0" class="p-3 text-sm text-gray-500 text-center"> -->
                  <!-- No patients found. -->
                <!-- </div> -->
                <!-- <button -->
                  <!-- v-for="p in filteredPatients" -->
                  <!-- :key="p.id" -->
                  <!-- type="button" -->
                  <!-- @click="selectPatient(p)" -->
                  <!-- class="w-full text-left px-4 py-3 hover:bg-indigo-50 flex justify-between items-center group transition-colors" -->
                <!-- > -->
                  <!-- <span class="font-medium text-gray-800 group-hover:text-indigo-700"> -->
                    <!-- {{ p.first_name }} {{ p.last_name }} -->
                  <!-- </span> -->
                  <!-- <span class="text-xs text-gray-400 group-hover:text-indigo-500"> -->
                    <!-- {{ new Date(p.birth).getFullYear() }} -->
                  <!-- </span> -->
                <!-- </button> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-6"> -->
            <!-- <div> -->
              <!-- <label class="block text-sm font-semibold text-gray-700 mb-2">Date *</label> -->
              <!-- <input -->
                <!-- v-model="form.date" -->
                <!-- type="date" -->
                <!-- :min="today" -->
                <!-- required -->
                <!-- class="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500" -->
              <!-- /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="block text-sm font-semibold text-gray-700 mb-2">Time *</label> -->
              <!-- <input -->
                <!-- v-model="form.time" -->
                <!-- type="time" -->
                <!-- required -->
                <!-- class="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500" -->
              <!-- /> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="bg-gray-50 p-4 rounded-xl border border-gray-200"> -->
            <!-- <p class="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">Examination Type</p> -->
            <!-- <div class="grid grid-cols-2 md:grid-cols-3 gap-4"> -->
              <!-- <label class="flex items-center space-x-3 p-2 rounded hover:bg-white transition cursor-pointer select-none"> -->
                <!-- <input v-model="form.consultation" type="checkbox" class="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300" /> -->
                <!-- <span class="text-gray-700 font-medium">Consultation</span> -->
              <!-- </label> -->
              <!-- <label class="flex items-center space-x-3 p-2 rounded hover:bg-white transition cursor-pointer select-none"> -->
                <!-- <input v-model="form.EKG" type="checkbox" class="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300" /> -->
                <!-- <span class="text-gray-700 font-medium">ECG</span> -->
              <!-- </label> -->
              <!-- <label class="flex items-center space-x-3 p-2 rounded hover:bg-white transition cursor-pointer select-none"> -->
                <!-- <input v-model="form.echography" type="checkbox" class="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300" /> -->
                <!-- <span class="text-gray-700 font-medium">Echography</span> -->
              <!-- </label> -->
              <!-- <label class="flex items-center space-x-3 p-2 rounded hover:bg-white transition cursor-pointer select-none"> -->
                <!-- <input v-model="form.ABPM" type="checkbox" class="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300" /> -->
                <!-- <span class="text-gray-700 font-medium">ABPM</span> -->
              <!-- </label> -->
              <!-- <label class="flex items-center space-x-3 p-2 rounded hover:bg-white transition cursor-pointer select-none"> -->
                <!-- <input v-model="form.Holter" type="checkbox" class="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300" /> -->
                <!-- <span class="text-gray-700 font-medium">Holter</span> -->
              <!-- </label> -->
              <!-- <label class="flex items-center space-x-3 p-2 rounded hover:bg-white transition cursor-pointer select-none"> -->
                <!-- <input v-model="form.stress_test" type="checkbox" class="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300" /> -->
                <!-- <span class="text-gray-700 font-medium">Stress Test</span> -->
              <!-- </label> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-6"> -->
             <!-- <div> -->
                <!-- <label class="flex items-center space-x-3 p-3 border border-red-200 bg-red-50 rounded-lg cursor-pointer hover:bg-red-100 transition select-none"> -->
                  <!-- <input v-model="form.emergency" type="checkbox" class="w-5 h-5 text-red-600 rounded focus:ring-red-500 border-red-300" /> -->
                  <!-- <span class="text-red-700 font-bold">Emergency / Urgent</span> -->
                <!-- </label> -->
             <!-- </div> -->
             <!-- <div> -->
               <!-- <label class="block text-sm font-semibold text-gray-700 mb-2">Paid Amount (DZD)</label> -->
               <!-- <div class="relative"> -->
                 <!-- <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">$</span> -->
                 <!-- <input -->
                  <!-- v-model.number="form.paid" -->
                  <!-- type="number" -->
                  <!-- min="0" -->
                  <!-- class="w-full pl-7 px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500" -->
                  <!-- placeholder="0" -->
                 <!-- /> -->
               <!-- </div> -->
             <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="flex justify-end gap-4 pt-6 border-t mt-4"> -->
            <!-- <button -->
              <!-- type="button" -->
              <!-- @click="close" -->
              <!-- class="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors" -->
            <!-- > -->
              <!-- Cancel -->
            <!-- </button> -->
            <!-- <button -->
              <!-- type="submit" -->
              <!-- :disabled="!isFormValid" -->
              <!-- class="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg" -->
            <!-- > -->
              <!-- Confirm Appointment -->
            <!-- </button> -->
          <!-- </div> -->
        <!-- </form> -->
      <!-- </div> -->
    <!-- </div> -->
  <!-- </Teleport> -->
<!-- </template> -->
