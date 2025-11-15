<script setup lang="ts">
import type { Patient } from '../stores/patient'

defineProps<{
  patient: Patient
}>()
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
    <section>
      <h2 class="text-xl font-semibold mb-4">Ordonnances (Prescriptions)</h2>
      <div v-if="patient.ordonnances.length" class="space-y-4">
        <div v-for="ord in patient.ordonnances" :key="ord.id" class="border border-gray-200 rounded-md p-4">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="font-medium text-gray-900">{{ ord.medication }}</h3>
              <p class="text-sm text-gray-500 mt-1">Dosage: {{ ord.dosage }}</p>
              <p class="text-sm text-gray-500">Date: {{ formatDate(ord.date) }}</p>
            </div>
            <span class="text-sm text-gray-400">{{ ord.notes }}</span>
          </div>
        </div>
      </div>
      <p v-else class="text-gray-500">No ordonnances recorded.</p>
    </section>
    <section>
      <h2 class="text-xl font-semibold mb-4">Certificates</h2>
      <div v-if="patient.certificates.length" class="space-y-4">
        <div v-for="cert in patient.certificates" :key="cert.id" class="border border-gray-200 rounded-md p-4">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="font-medium text-gray-900">{{ cert.type }}</h3>
              <p class="text-sm text-gray-500 mt-1">Duration: {{ cert.duration }}</p>
              <p class="text-sm text-gray-500">Date: {{ formatDate(cert.date) }}</p>
            </div>
            <span class="text-sm text-gray-400">{{ cert.notes }}</span>
          </div>
        </div>
      </div>
      <p v-else class="text-gray-500">No certificates recorded.</p>
    </section>
  </div>
</template>

<script lang="ts">
function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-US')
}
</script>
