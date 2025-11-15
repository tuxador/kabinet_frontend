
<script setup lang="ts">

import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { usePatientStore } from '../stores/patient'  // Updated
import type { Patient } from '../stores/patient'  // Updated

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'added'): void
}>()

const patientStore = usePatientStore()  // Updated





const form = ref({
  name: '',
  dob: '',
  gender: '',
  address: '',
  phone: '',
  email: ''
})

const isFormValid = computed(() => {
  return form.value.name && form.value.dob && form.value.gender
})

watch(() => props.visible, (newVal) => {
  if (newVal) {
    // Reset form on open
    Object.keys(form.value).forEach(key => (form.value as any)[key] = '')
  }
})

const close = (): void => {
  emit('close')
}

const handleBackdropClick = (e: MouseEvent): void => {
  if (e.target === e.currentTarget) close()
}

const submitForm = (): void => {
  if (!isFormValid.value) return
  const newPatient = {
    name: form.value.name,
    demographics: {
      dob: new Date(form.value.dob).toISOString(),  // Convert to ISO
      gender: form.value.gender,
      address: form.value.address,
      phone: form.value.phone,
      email: form.value.email
    }
  }
  patientStore.addPatient(newPatient)
  emit('added')  // Optional emit
  close()
  // Optional: Alert success or toast
  alert('Patient added successfully!')
}

// ESC close
const handleKeydown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape') close()
}

onMounted(() => document.addEventListener('keydown', handleKeydown))
onUnmounted(() => document.removeEventListener('keydown', handleKeydown))
</script>



<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      @click="handleBackdropClick"
    >
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto shadow-xl">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-2xl font-bold text-gray-900">Add New Patient</h2>
          <button @click="close" class="text-gray-400 hover:text-gray-600 text-2xl font-bold" aria-label="Close">
            &times;
          </button>
        </div>
        <form @submit.prevent="submitForm" class="space-y-4">
          <div>
            <label for="name" class="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              v-model="form.name"
              id="name"
              type="text"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label for="dob" class="block text-sm font-medium text-gray-700 mb-1">Date of Birth *</label>
            <input
              v-model="form.dob"
              id="dob"
              type="date"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label for="gender" class="block text-sm font-medium text-gray-700 mb-1">Gender *</label>
            <select
              v-model="form.gender"
              id="gender"
              required
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label for="address" class="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input
              v-model="form.address"
              id="address"
              type="text"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label for="phone" class="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              v-model="form.phone"
              id="phone"
              type="tel"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label for="email" class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              v-model="form.email"
              id="email"
              type="email"
              class="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div class="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              @click="close"
              class="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="!isFormValid"
              class="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-gray-400 transition-colors"
            >
              Add Patient
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

