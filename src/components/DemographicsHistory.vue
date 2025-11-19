<script setup lang="ts">
import { ref, watch } from 'vue'
import { usePatientStore } from '../stores/patient'

const props = defineProps<{
  patient: any
}>()

const patientStore = usePatientStore()
const isEditing = ref(false)

// THIS IS THE MISSING PART — define the form!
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
  assurance: ''
})

// Initialize form when patient changes
watch(() => props.patient, (p) => {
  if (p) {
    formDemographics.value = {
      first_name: p.first_name || '',
      last_name: p.last_name || '',
      birth: p.birth || '',
      birth_place: p.birth_place || '',
      gender: p.gender || '',
      adresse: p.adresse || '',
      phone1: p.phone1 || '',
      phone2: p.phone2 || '',
      profession: p.profession || '',
      assurance: p.assurance || ''
    }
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
      assurance: props.patient.assurance || ''
    })
  }
}

const saveEdit = async () => {
  if (!props.patient) return

  try {
    await patientStore.updatePatient(props.patient.id, formDemographics.value)
    isEditing.value = false
    alert('Patient updated!')
  } catch (err) {
    alert('Failed to update')
    console.error(err)
  }
}
</script>

<template>
  <div class="bg-white rounded-lg shadow p-6">
    <div class="flex justify-between items-center mb-6">
      <h2 class="text-2xl font-bold">Demographics</h2>
      <button v-if="!isEditing" @click="startEdit" class="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
        Edit
      </button>
    </div>

    <!-- Edit Form -->
    <form v-if="isEditing" @submit.prevent="saveEdit" class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <input v-model="formDemographics.first_name" placeholder="First Name" required class="px-4 py-2 border rounded-md" />
        <input v-model="formDemographics.last_name" placeholder="Last Name" required class="px-4 py-2 border rounded-md" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <input v-model="formDemographics.birth" type="date" required class="px-4 py-2 border rounded-md" />
        <input v-model="formDemographics.birth_place" placeholder="Birth Place" required class="px-4 py-2 border rounded-md" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <select v-model="formDemographics.gender" required class="px-4 py-2 border rounded-md">
          <option value="M">Male</option>
          <option value="F">Female</option>
          <option value="O">Other</option>
        </select>
        <input v-model="formDemographics.assurance" placeholder="Assurance" required class="px-4 py-2 border rounded-md" />
      </div>
      <div>
        <input v-model="formDemographics.adresse" placeholder="Address" class="w-full px-4 py-2 border rounded-md" />
      </div>
      <div class="grid grid-cols-2 gap-4">
        <input v-model="formDemographics.phone1" placeholder="Phone 1" class="px-4 py-2 border rounded-md" />
        <input v-model="formDemographics.phone2" placeholder="Phone 2" class="px-4 py-2 border rounded-md" />
      </div>

      <div class="flex justify-end gap-3 pt-4">
        <button type="button" @click="cancelEdit" class="px-5 py-2 bg-gray-300 rounded-md">Cancel</button>
        <button type="submit" class="px-5 py-2 bg-indigo-600 text-white rounded-md">Save</button>
      </div>
    </form>

    <!-- View Mode -->
    <div v-else class="space-y-4 text-lg">
      <div class="grid grid-cols-2 gap-6">
        <div><span class="text-gray-500">Name:</span> {{ patient?.first_name }} {{ patient?.last_name }}</div>
        <div><span class="text-gray-500">Gender:</span> {{ patient?.gender === 'M' ? 'Male' : patient?.gender === 'F' ? 'Female' : 'Other' }}</div>
      </div>
      <div class="grid grid-cols-2 gap-6">
        <div><span class="text-gray-500">Birth:</span> {{ patient?.birth ? new Date(patient.birth).toLocaleDateString() : '—' }}</div>
        <div><span class="text-gray-500">Birth Place:</span> {{ patient?.birth_place || '—' }}</div>
      </div>
      <div class="grid grid-cols-2 gap-6">
        <div><span class="text-gray-500">Address:</span> {{ patient?.adresse || '—' }}</div>
        <div><span class="text-gray-500">Assurance:</span> {{ patient?.assurance || '—' }}</div>
      </div>
      <div class="grid grid-cols-2 gap-6">
        <div><span class="text-gray-500">Phone 1:</span> {{ patient?.phone1 || '—' }}</div>
        <div><span class="text-gray-500">Phone 2:</span> {{ patient?.phone2 || '—' }}</div>
      </div>
    </div>
  </div>
</template>


<!-- <script setup lang="ts"> -->
<!-- import { ref, computed, watch } from 'vue' -->
<!-- import { usePatientStore } from '../stores/patient' -->

<!-- const props = defineProps<{ -->
  <!-- patient: any  // Accept patient object -->
<!-- }>() -->

<!-- const patientStore = usePatientStore() -->
<!-- const isEditing = ref(false) -->

<!-- // Form for editing -->
<!-- const formDemographics = ref({ -->
  <!-- first_name: '', -->
  <!-- last_name: '', -->
  <!-- birth: '', -->
  <!-- birth_place: '', -->
  <!-- gender: '' as 'M' | 'F' | 'O', -->
  <!-- adresse: '', -->
  <!-- phone1: '', -->
  <!-- phone2: '', -->
  <!-- profession: '', -->
  <!-- assurance: '' -->
<!-- }) -->

<!-- // Initialize form when patient loads or edit starts -->
<!-- watch(() => props.patient, (p) => { -->
  <!-- if (p) { -->
    <!-- formDemographics.value = { -->
      <!-- first_name: p.first_name || '', -->
      <!-- last_name: p.last_name || '', -->
      <!-- birth: p.birth || '', -->
      <!-- birth_place: p.birth_place || '', -->
      <!-- gender: p.gender || '', -->
      <!-- adresse: p.adresse || '', -->
      <!-- phone1: p.phone1 || '', -->
      <!-- phone2: p.phone2 || '', -->
      <!-- profession: p.profession || '', -->
      <!-- assurance: p.assurance || '' -->
    <!-- } -->
  <!-- } -->
<!-- }, { immediate: true }) -->

<!-- const startEdit = () => { -->
  <!-- isEditing.value = true -->
<!-- } -->

<!-- const cancelEdit = () => { -->
  <!-- isEditing.value = false -->
  <!-- // Re-initialize from current patient -->
  <!-- if (props.patient) { -->
    <!-- Object.assign(formDemographics.value, { -->
      <!-- first_name: props.patient.first_name || '', -->
      <!-- last_name: props.patient.last_name || '', -->
      <!-- birth: props.patient.birth || '', -->
      <!-- birth_place: props.patient.birth_place || '', -->
      <!-- gender: props.patient.gender || '', -->
      <!-- adresse: props.patient.adresse || '', -->
      <!-- phone1: props.patient.phone1 || '', -->
      <!-- phone2: props.patient.phone2 || '', -->
      <!-- profession: props.patient.profession || '', -->
      <!-- assurance: props.patient.assurance || '' -->
    <!-- }) -->
  <!-- } -->
<!-- } -->

<!-- const saveEdit = async () => { -->
  <!-- if (!props.patient) return -->

  <!-- try { -->
    <!-- await patientStore.updatePatient(props.patient.id, formDemographics.value) -->
    <!-- isEditing.value = false -->
    <!-- alert('Patient updated successfully!') -->
  <!-- } catch (err) { -->
    <!-- alert('Failed to update patient') -->
    <!-- console.error(err) -->
  <!-- } -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="bg-white rounded-lg shadow p-6"> -->
    <!-- <div class="flex justify-between items-center mb-6"> -->
      <!-- <h2 class="text-2xl font-bold text-gray-900">Demographics</h2> -->
      <!-- <button -->
        <!-- v-if="!isEditing" -->
        <!-- @click="startEdit" -->
        <!-- class="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition" -->
      <!-- > -->
        <!-- Edit -->
      <!-- </button> -->
    <!-- </div> -->

    <!-- Edit Mode -->
    <!-- <form v-if="isEditing" @submit.prevent="saveEdit" class="space-y-4"> -->
      <!-- <div class="grid grid-cols-2 gap-4"> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">First Name</label> -->
          <!-- <input v-model="formDemographics.first_name" required class="w-full px-3 py-2 border rounded-md" /> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Last Name</label> -->
          <!-- <input v-model="formDemographics.last_name" required class="w-full px-3 py-2 border rounded-md" /> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div class="grid grid-cols-2 gap-4"> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label> -->
          <!-- <input v-model="formDemographics.birth" type="date" required class="w-full px-3 py-2 border rounded-md" /> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Place of Birth</label> -->
          <!-- <input v-model="formDemographics.birth_place" required class="w-full px-3 py-2 border rounded-md" /> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div class="grid grid-cols-2 gap-4"> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Gender</label> -->
          <!-- <select v-model="formDemographics.gender" required class="w-full px-3 py-2 border rounded-md"> -->
            <!-- <option value="M">Male</option> -->
            <!-- <option value="F">Female</option> -->
            <!-- <option value="O">Other</option> -->
          <!-- </select> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Assurance</label> -->
          <!-- <input v-model="formDemographics.assurance" required class="w-full px-3 py-2 border rounded-md" /> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div> -->
        <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Address</label> -->
        <!-- <input v-model="formDemographics.adresse" class="w-full px-3 py-2 border rounded-md" /> -->
      <!-- </div> -->

      <!-- <div class="grid grid-cols-2 gap-4"> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Phone 1</label> -->
          <!-- <input v-model="formDemographics.phone1" type="tel" class="w-full px-3 py-2 border rounded-md" /> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Phone 2</label> -->
          <!-- <input v-model="formDemographics.phone2" type="tel" class="w-full px-3 py-2 border rounded-md" /> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div class="flex justify-end gap-3 pt-4"> -->
        <!-- <button type="button" @click="cancelEdit" class="px-5 py-2 bg-gray-300 rounded-md hover:bg-gray-400"> -->
          <!-- Cancel -->
        <!-- </button> -->
        <!-- <button type="submit" class="px-5 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"> -->
          <!-- Save Changes -->
        <!-- </button> -->
      <!-- </div> -->
    <!-- </form> -->

    <!-- View Mode -->
    <!-- <div v-else class="space-y-4"> -->
      <!-- <div class="grid grid-cols-2 gap-6"> -->
        <!-- <div> -->
          <!-- <p class="text-sm text-gray-500">Full Name</p> -->
          <!-- <p class="text-lg font-medium">{{ patient?.first_name }} {{ patient?.last_name }}</p> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <p class="text-sm text-gray-500">Gender</p> -->
          <!-- <p class="text-lg font-medium">{{ patient?.gender === 'M' ? 'Male' : patient?.gender === 'F' ? 'Female' : 'Other' }}</p> -->
        <!-- </div> -->
      <!-- </div> -->
      <!-- <div class="grid grid-cols-2 gap-6"> -->
        <!-- <div> -->
          <!-- <p class="text-sm text-gray-500">Date of Birth</p> -->
          <!-- <p class="text-lg font-medium">{{ patient?.birth ? new Date(patient.birth).toLocaleDateString() : '—' }}</p> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <p class="text-sm text-gray-500">Place of Birth</p> -->
          <!-- <p class="text-lg font-medium">{{ patient?.birth_place || '—' }}</p> -->
        <!-- </div> -->
      <!-- </div> -->
      <!-- <div class="grid grid-cols-2 gap-6"> -->
        <!-- <div> -->
          <!-- <p class="text-sm text-gray-500">Address</p> -->
          <!-- <p class="text-lg font-medium">{{ patient?.adresse || '—' }}</p> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <p class="text-sm text-gray-500">Assurance</p> -->
          <!-- <p class="text-lg font-medium">{{ patient?.assurance || '—' }}</p> -->
        <!-- </div> -->
      <!-- </div> -->
      <!-- <div class="grid grid-cols-2 gap-6"> -->
        <!-- <div> -->
          <!-- <p class="text-sm text-gray-500">Phone 1</p> -->
          <!-- <p class="text-lg font-medium">{{ patient?.phone1 || '—' }}</p> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <p class="text-sm text-gray-500">Phone 2</p> -->
          <!-- <p class="text-lg font-medium">{{ patient?.phone2 || '—' }}</p> -->
        <!-- </div> -->
      <!-- </div> -->
    <!-- </div> -->
  <!-- </div> -->
<!-- </template> -->

<!-- <script setup lang="ts"> -->
<!-- import { ref, computed } from 'vue'  // Removed unused nextTick -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import type { Patient } from '../types/patient'  // Fixed: Import from types for consistency -->

<!-- const props = defineProps<{ -->
  <!-- patient: Patient | null -->
<!-- }>() -->

<!-- const patientStore = usePatientStore() -->

<!-- const isEditingDemographics = ref(false) -->
<!-- const isEditingHistory = ref(false) -->

<!-- // Assume formDemographics ref is defined here (from your comment: unchanged) -->
<!-- // const formDemographics = ref({ name: '', dob: '', gender: '' })  // Example; adjust as needed -->

<!-- const isDemographicsValid = computed(() => { -->
  <!-- if (!props.patient || !formDemographics.value) return false  // Guard: formDemographics must exist -->
  <!-- return formDemographics.value.name && formDemographics.value.dob && formDemographics.value.gender -->
<!-- }) -->

<!-- const saveDemographics = async () => { -->
  <!-- if (!props.patient || !isDemographicsValid.value) return -->
  <!-- // Map to backend fields (e.g., dob → birth) -->
  <!-- const updates = { -->
    <!-- ...formDemographics.value, -->
    <!-- birth: formDemographics.value.dob  // Fixed: Map dob to birth -->
  <!-- } -->
  <!-- delete updates.dob  // Remove frontend-only field -->
  <!-- await patientStore.updatePatient(props.patient.id, updates) -->
  <!-- isEditingDemographics.value = false -->
  <!-- // Reload patient if needed -->
<!-- } -->

<!-- const cancelDemographics = () => { -->
  <!-- if (!props.patient) return -->
  <!-- // Reset form to patient data (map birth → dob for display) -->
  <!-- formDemographics.value = { -->
    <!-- name: `${props.patient.first_name} ${props.patient.last_name}`,  // Fixed: Compute from first/last -->
    <!-- dob: props.patient.birth,  // Fixed: Use birth -->
    <!-- gender: props.patient.gender -->
  <!-- } -->
  <!-- isEditingDemographics.value = false -->
<!-- } -->

<!-- // History functions unchanged (assume they exist) -->
<!-- // ... -->

<!-- const formatDate = (isoString: string): string => { -->
  <!-- if (!isoString) return 'N/A' -->
  <!-- return new Date(isoString).toLocaleDateString('en-US') -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div> -->
    <!-- Demographics Section -->
    <!-- <div class="mb-8"> -->
      <!-- <div class="flex justify-between items-center mb-4"> -->
        <!-- <h2 class="text-xl font-semibold">Demographics</h2> -->
        <!-- <button -->
          <!-- v-if="patient && !isEditingDemographics" -->
          <!-- @click="isEditingDemographics = true" -->
          <!-- class="px-3 py-1 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700 transition-colors" -->
        <!-- > -->
          <!-- Edit -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- Edit Form (guard patient) -->
      <!-- <form v-if="patient && isEditingDemographics" @submit.prevent="saveDemographics" class="space-y-4"> -->
        <!-- Form fields (map dob <-> birth as needed) -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Full Name</label> -->
          <!-- <input v-model="formDemographics.name" type="text" required class="w-full px-3 py-2 border border-gray-300 rounded-md" /> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label> -->
          <!-- <input v-model="formDemographics.dob" type="date" required class="w-full px-3 py-2 border border-gray-300 rounded-md" /> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Gender</label> -->
          <!-- <select v-model="formDemographics.gender" required class="w-full px-3 py-2 border border-gray-300 rounded-md"> -->
            <!-- <option value="MALE">Male</option> -->
            <!-- <option value="FEMALE">Female</option> -->
          <!-- </select> -->
        <!-- </div> -->
        <!-- <div class="flex justify-end space-x-2"> -->
          <!-- <button type="button" @click="cancelDemographics" class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md">Cancel</button> -->
          <!-- <button type="submit" :disabled="!isDemographicsValid" class="px-4 py-2 bg-indigo-600 text-white rounded-md">Save</button> -->
        <!-- </div> -->
      <!-- </form> -->

      <!-- View Mode (guard patient) -->
      <!-- <dl v-else-if="patient" class="space-y-3">  <!-- Fixed: v-else-if to avoid flash --> -->
        <!-- <div> -->
          <!-- <dt class="text-sm font-medium text-gray-500">Full Name</dt> -->
          <!-- <dd class="text-sm text-gray-900">{{ patient.first_name }} {{ patient.last_name }}</dd>  <!-- Fixed: Flat fields --> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <dt class="text-sm font-medium text-gray-500">Date of Birth</dt> -->
          <!-- <dd class="text-sm text-gray-900">{{ formatDate(patient.birth) }}</dd>  <!-- Fixed: patient.birth (no demographics.dob) --> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <dt class="text-sm font-medium text-gray-500">Gender</dt> -->
          <!-- <dd class="text-sm text-gray-900">{{ patient.gender }}</dd> -->
        <!-- </div> -->
        <!-- Add other fields as needed, e.g., birth_place, adresse -->
      <!-- </dl> -->
      <!-- <div v-else class="text-center py-4 text-gray-500">Loading demographics...</div>  <!-- Loading fallback --> -->
    <!-- </div> -->

    <!-- History Section (guard patient) -->
    <!-- <div v-if="patient"> -->
      <!-- History list/form (unchanged, but ensure guards inside) -->
      <!-- <h2 class="text-xl font-semibold mb-4">Medical History</h2> -->
      <!-- ... existing history code ... -->
    <!-- </div> -->
    <!-- <div v-else class="text-center py-4 text-gray-500">Loading history...</div> -->
  <!-- </div> -->
<!-- </template> -->
