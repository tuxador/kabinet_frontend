<!-- src/components/OrdonnancesCertificates.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import { format } from 'date-fns'
import type { Patient } from '@/types/patient'

const props = defineProps<{
  patient: Patient
}>()

const emit = defineEmits(['refresh-patient'])

const refresh = () => emit('refresh-patient')

// Safe access to relations (in case backend sends null)
const ordonnances = computed(() => props.patient?.ordonnances || [])
const certificats = computed(() => props.patient?.certificats || [])
const arrets = computed(() => props.patient?.arrets || [])
const stomatos = computed(() => props.patient?.stomatos || [])

// Modals
const showOrdo = ref(false)
const showCert = ref(false)
const showArret = ref(false)
const showStomato = ref(false)

// Forms
const ordoForm = ref({ medication: '', dosage: '', duration: '', notes: '' })
const certForm = ref({ type: 'Médical', duration_days: 1, notes: '' })
const arretForm = ref({ start_date: '', end_date: '', reason: '' })
const stomatoForm = ref({ date: '', findings: '', treatment: '' })

const today = new Date().toISOString().split('T')[0]

// Helpers
const formatDate = (d: string | Date | null) => {
  if (!d) return 'N/A'
  return format(new Date(d), 'dd/MM/yyyy')
}

const resetForms = () => {
  ordoForm.value = { medication: '', dosage: '', duration: '', notes: '' }
  certForm.value = { type: 'Médical', duration_days: 1, notes: '' }
  arretForm.value = { start_date: '', end_date: '', reason: '' }
  stomatoForm.value = { date: today, findings: '', treatment: '' }
}

// CRUD Actions
const createOrdonnance = async () => {
  await axios.post(`/patients/${props.patient.id}/ordonnances`, ordoForm.value)
  showOrdo.value = false
  resetForms()
  refresh()
}

const createCertificat = async () => {
  await axios.post(`/patients/${props.patient.id}/certificats`, certForm.value)
  showCert.value = false
  resetForms()
  refresh()
}

const createArret = async () => {
  await axios.post(`/patients/${props.patient.id}/arrets`, arretForm.value)
  showArret.value = false
  resetForms()
  refresh()
}

const createStomato = async () => {
  await axios.post(`/patients/${props.patient.id}/stomatos`, {
    ...stomatoForm.value,
    date: stomatoForm.value.date || today
  })
  showStomato.value = false
  resetForms()
  refresh()
}

const deleteItem = async (endpoint: string, id: number) => {
  if (!confirm('Supprimer cet élément ?')) return
  await axios.delete(`/${endpoint}/${id}`)
  refresh()
}

const openPdf = (url: string) => {
  if (typeof window !== 'undefined') {  // Safety check (though not needed in browser)
    window.open(url, '_blank')
  }
}

</script>

<template>
  <div class="space-y-12 py-6">

    <!-- ORDONNANCES -->
    <section>
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-bold text-gray-800">Ordonnances</h2>
        <button @click="showOrdo = true; resetForms()" class="btn-primary">
          + Nouvelle ordonnance
        </button>
      </div>

      <div v-if="ordonnances.length" class="space-y-4">
        <div v-for="o in ordonnances" :key="o.id" class="card">
          <div class="flex justify-between items-start">
            <div>
              <p class="font-semibold text-lg">{{ o.medication }}</p>
              <p class="text-gray-600">Dosage: {{ o.dosage || '—' }}</p>
              <p class="text-sm text-gray-500">Durée: {{ o.duration || 'Non précisée' }}</p>
              <p class="text-xs text-gray-500 mt-1">Date: {{ formatDate(o.date || o.created_at) }}</p>
              <p v-if="o.notes" class="text-sm italic text-gray-600 mt-2">{{ o.notes }}</p>
            </div>
            <div class="flex gap-2">
          <button @click="openPdf(`/ordonnances/${o.id}/export`)" class="btn-pdf">
            PDF
          </button>

              <button @click="deleteItem('ordonnances', o.id)" class="btn-delete">
                Supprimer
              </button>
            </div>
          </div>
        </div>
      </div>
      <p v-else class="text-gray-500 italic">Aucune ordonnance enregistrée.</p>
    </section>

    <!-- CERTIFICATS -->
    <section>
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-bold text-gray-800">Certificats médicaux</h2>
        <button @click="showCert = true; resetForms()" class="btn-primary">
          + Nouveau certificat
        </button>
      </div>

      <div v-if="certificats.length" class="space-y-4">
        <div v-for="c in certificats" :key="c.id" class="card">
          <div class="flex justify-between items-start">
            <div>
              <p class="font-semibold text-lg">{{ c.type }}</p>
              <p class="text-gray-600">Durée: {{ c.duration_days }} jour{{ c.duration_days > 1 ? 's' : '' }}</p>
              <p class="text-xs text-gray-500 mt-1">Émis le {{ formatDate(c.date || c.created_at) }}</p>
              <p v-if="c.notes" class="text-sm italic text-gray-600 mt-2">{{ c.notes }}</p>
            </div>
            <div class="flex gap-2">
              <button @click="openPdf(`/certificats/${c.id}/export`)" class="btn-pdf">
                PDF
              </button>
              <button @click="deleteItem('certificats', c.id)" class="btn-delete">
                Supprimer
              </button>
            </div>
          </div>
        </div>
      </div>
      <p v-else class="text-gray-500 italic">Aucun certificat enregistré.</p>
    </section>

    <!-- ARRÊTS DE TRAVAIL -->
    <section>
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-bold text-gray-800">Arrêts de travail</h2>
        <button @click="showArret = true; resetForms()" class="btn-primary">
          + Nouvel arrêt
        </button>
      </div>

      <div v-if="arrets.length" class="space-y-4">
        <div v-for="a in arrets" :key="a.id" class="card">
          <p class="font-semibold">
            Du {{ formatDate(a.start_date) }} au {{ formatDate(a.end_date) }}
          </p>
          <p class="text-gray-600 mt-1">Motif: {{ a.reason }}</p>
          <div class="mt-4 flex gap-2">
            <button @click="openPdf(`/arrets/${a.id}/export`)" class="btn-pdf">
              PDF
            </button>
            <button @click="deleteItem('arrets', a.id)" class="btn-delete">
              Supprimer
            </button>
          </div>
        </div>
      </div>
      <p v-else class="text-gray-500 italic">Aucun arrêt de travail.</p>
    </section>

    <!-- EXAMENS STOMATOLOGIQUES -->
    <section>
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-bold text-gray-800">Examens stomatologiques</h2>
        <button @click="showStomato = true; resetForms(); stomatoForm.date = today" class="btn-primary">
          + Nouvel examen
        </button>
      </div>

      <div v-if="stomatos.length" class="space-y-4">
        <div v-for="s in stomatos" :key="s.id" class="card">
          <p class="text-sm text-gray-500">Date: {{ formatDate(s.date || s.created_at) }}</p>
          <p class="font-medium mt-1">Constatations: {{ s.findings }}</p>
          <p class="text-sm text-gray-600 mt-1">Traitement: {{ s.treatment || 'Aucun' }}</p>
          <button @click="deleteItem('stomatos', s.id)" class="btn-delete mt-3">
            Supprimer
          </button>
        </div>
      </div>
      <p v-else class="text-gray-500 italic">Aucun examen stomatologique.</p>
    </section>

    <!-- MODALS (simple inline, easy to copy) -->
    <!-- Ordonnance Modal -->
    <teleport to="body">
      <div v-if="showOrdo" class="modal-overlay" @click.self="showOrdo = false">
        <div class="modal-card">
          <h3 class="text-lg font-bold mb-4">Nouvelle ordonnance</h3>
          <form @submit.prevent="createOrdonnance">
            <input v-model="ordoForm.medication" placeholder="Médicament" required class="input" />
            <input v-model="ordoForm.dosage" placeholder="Posologie (ex: 1 cp/j)" required class="input mt-3" />
            <input v-model="ordoForm.duration" placeholder="Durée (ex: 10 jours)" class="input mt-3" />
            <textarea v-model="ordoForm.notes" placeholder="Notes complémentaires" class="input mt-3" rows="3"></textarea>
            <div class="mt-5 flex gap-3">
              <button type="submit" class="btn-primary">Créer</button>
              <button type="button" @click="showOrdo = false" class="btn-secondary">Annuler</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Certificat Modal -->
      <div v-if="showCert" class="modal-overlay" @click.self="showCert = false">
        <div class="modal-card">
          <h3 class="text-lg font-bold mb-4">Nouveau certificat</h3>
          <form @submit.prevent="createCertificat">
            <select v-model="certForm.type" class="input">
              <option>Médical</option>
              <option>De complaisance</option>
              <option>Sportif</option>
              <option>Autres</option>
            </select>
            <input type="number" v-model="certForm.duration_days" min="1" placeholder="Durée en jours" required class="input mt-3" />
            <textarea v-model="certForm.notes" placeholder="Notes" class="input mt-3" rows="3"></textarea>
            <div class="mt-5 flex gap-3">
              <button type="submit" class="btn-primary">Créer</button>
              <button type="button" @click="showCert = false" class="btn-secondary">Annuler</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Arret Modal -->
      <div v-if="showArret" class="modal-overlay" @click.self="showArret = false">
        <div class="modal-card">
          <h3 class="text-lg font-bold mb-4">Nouvel arrêt de travail</h3>
          <form @submit.prevent="createArret">
            <input type="date" v-model="arretForm.start_date" required class="input" />
            <input type="date" v-model="arretForm.end_date" required class="input mt-3" />
            <textarea v-model="arretForm.reason" placeholder="Motif de l'arrêt" required class="input mt-3" rows="3"></textarea>
            <div class="mt-5 flex gap-3">
              <button type="submit" class="btn-primary">Créer</button>
              <button type="button" @click="showArret = false" class="btn-secondary">Annuler</button>
            </div>
          </form>
        </div>
      </div>

      <!-- Stomato Modal -->
      <div v-if="showStomato" class="modal-overlay" @click.self="showStomato = false">
        <div class="modal-card">
          <h3 class="text-lg font-bold mb-4">Nouvel examen stomatologique</h3>
          <form @submit.prevent="createStomato">
            <input type="date" v-model="stomatoForm.date" class="input" />
            <textarea v-model="stomatoForm.findings" placeholder="Constatations" required class="input mt-3" rows="3"></textarea>
            <textarea v-model="stomatoForm.treatment" placeholder="Traitement proposé" class="input mt-3" rows="3"></textarea>
            <div class="mt-5 flex gap-3">
              <button type="submit" class="btn-primary">Enregistrer</button>
              <button type="button" @click="showStomato = false" class="btn-secondary">Annuler</button>
            </div>
          </form>
        </div>
      </div>
    </teleport>
  </div>
</template>


 <!-- <style > -->
<!-- @reference '../style.css'; -->

<!-- @layer utilities { -->
  <!-- .card { -->
    <!-- @apply bg-white rounded-xl shadow-md p-6 border border-gray-100; -->
  <!-- } -->
  <!-- .btn-primary { -->
    <!-- @apply bg-indigo-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition; -->
  <!-- } -->
  <!-- .btn-pdf { -->
    <!-- @apply bg-blue-100 text-blue-700 px-4 py-1.5 rounded text-sm font-medium hover:bg-blue-200 transition; -->
  <!-- } -->
  <!-- .btn-delete { -->
    <!-- @apply bg-red-100 text-red-700 px-4 py-1.5 rounded text-sm font-medium hover:bg-red-200 transition; -->
  <!-- } -->
  <!-- .btn-secondary { -->
    <!-- @apply bg-gray-200 text-gray-800 px-5 py-2.5 rounded-lg; -->
  <!-- } -->
  <!-- .input { -->
    <!-- @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500; -->
  <!-- } -->
  <!-- .modal-overlay { -->
    <!-- @apply fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50; -->
  <!-- } -->
  <!-- .modal-card { -->
    <!-- @apply bg-white rounded-xl p-8 w-full max-w-lg shadow-2xl; -->
  <!-- } -->
<!-- } -->
 <!-- </style> -->
