<script setup lang="ts">
import { ref, watch, computed, onMounted } from 'vue'
import { usePatientStore } from '../stores/patient'
import { toast } from 'vue3-toastify';
import { Icon } from '@iconify/vue'

const props = defineProps<{
  patient: any
}>()

const emit = defineEmits(['refresh-patient'])

const patientStore = usePatientStore()
const isEditing = ref(false)

// Data sources for dropdowns
const wilayas = ref<{ id: number; wilaya: string }[]>([])
const availableTags = ref<{ id: number; tag: string }[]>([])

// Fetch dropdown data on mount
onMounted(async () => {
  try {
    // Assuming these actions exist in your store as per previous context
    // If they are not directly exposed, ensure patientStore has them or axios calls directly here
    if (patientStore.loadWilayas) {
      wilayas.value = await patientStore.loadWilayas()
    }
    if (patientStore.loadTags) {
      availableTags.value = await patientStore.loadTags()
    }
  } catch (e) {
    console.error('Failed to load dropdown data:', e)
  }
})

// --- BMI Computation ---
const bmi = computed(() => {
  const weight = props.patient?.weight
  const heightCm = props.patient?.length
  if (!weight || !heightCm) return null
  const heightM = heightCm / 100
  const value = weight / (heightM * heightM)
  return value.toFixed(1)
})

const getBmiLabel = (value: string | null) => {
  if (!value) return null
  const num = parseFloat(value)
  if (num < 18.5) return { label: 'Insuffisance', color: 'text-blue-600' }
  if (num < 25) return { label: 'Normal', color: 'text-green-600' }
  if (num < 30) return { label: 'Surpoids', color: 'text-orange-600' }
  return { label: 'Obésité', color: 'text-red-600' }
}

// --- FORM ---
const form = ref({
  first_name: '',
  last_name: '',
  birth: '',
  birth_place: '',
  gender: 'M',
  adresse: '',
  wilaya_id: null as number | null, // Added Wilaya
  phone1: '',
  phone2: '',
  profession: '',
  assurance: '',
  weight: null as number | null,
  length: null as number | null,
  history: '',
  surgery_history: '',
  allergy: '',
  hypertension: false,
  diabete: false,
  dyslipidemia: false,
  smoker: false,
  sedentarity: false,
  heredity: false,
  obesity: false,
  tag_ids: [] as number[] // Added Tags
})

const riskFactors = [
  { key: 'hypertension', label: 'Hypertension' },
  { key: 'diabete', label: 'Diabète' },
  { key: 'dyslipidemia', label: 'Dyslipidémie' },
  { key: 'obesity', label: 'Obésité' },
  { key: 'smoker', label: 'Tabac' },
  { key: 'sedentarity', label: 'Sédentarité' },
  { key: 'heredity', label: 'Hérédité' }
] as const

const getRiskFactorClass = (key: string, patient: any) => {
  return patient[key]
    ? 'bg-red-50 text-red-700 border-red-100 font-bold'
    : 'bg-gray-50 text-gray-400 border-gray-100 line-through opacity-60'
}

const hydrateForm = (p: any) => {
  if (!p) return
  Object.assign(form.value, {
    first_name: p.first_name || '',
    last_name: p.last_name || '',
    birth: p.birth || '',
    birth_place: p.birth_place || '',
    gender: p.gender || '',
    adresse: p.adresse || '',
    wilaya_id: p.wilaya_id || null, // Map Wilaya
    phone1: p.phone1 || '',
    phone2: p.phone2 || '',
    profession: p.profession || '',
    assurance: p.assurance || '',
    weight: p.weight || null,
    length: p.length || null,
    history: p.history || '',
    surgery_history: p.surgery_history || '',
    allergy: p.allergy || '',
    hypertension: !!p.hypertension,
    diabete: !!p.diabete,
    dyslipidemia: !!p.dyslipidemia,
    smoker: !!p.smoker,
    sedentarity: !!p.sedentarity,
    heredity: !!p.heredity,
    obesity: !!p.obesity,
    // Map existing tags objects to just their IDs for the form
    tag_ids: p.tags ? p.tags.map((t: any) => t.id) : []
  })
}

watch(() => props.patient, (p) => hydrateForm(p), { immediate: true })

const startEdit = () => {
  hydrateForm(props.patient)
  isEditing.value = true
}

const cancelEdit = () => {
  isEditing.value = false
  hydrateForm(props.patient)
}
const submitEdit = async () => {
  if (!form.value.first_name || !form.value.last_name) {
    toast.warning('Le nom et le prénom sont obligatoires.')
    return
  }

try {
    await patientStore.updatePatient(props.patient.id, { ...form.value })
    emit('refresh-patient')
    isEditing.value = false
    toast.success('Informations mises à jour.')
  } catch (e) {
    console.error('Failed to update patient:', e)
    toast.error('Échec de la mise à jour.')
  }

}
</script>

<template>
  <div v-if="patient">
    <div class="card bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

      <div class="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
        <h2 class="text-lg font-bold text-gray-900 flex items-center gap-2">
          <Icon icon="mdi:card-account-details-outline" class="w-5 h-5 text-indigo-600" />
          Informations Médicales
        </h2>
        <button v-if="!isEditing" @click="startEdit" class="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition">
          <Icon icon="mdi:pencil" class="w-4 h-4" /> Modifier
        </button>
      </div>

      <div class="p-6">

        <form v-if="isEditing" @submit.prevent="submitEdit" class="space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label class="label">Prénom</label>
              <input v-model="form.first_name" required class="input" />
            </div>
            <div>
              <label class="label">Nom</label>
              <input v-model="form.last_name" required class="input" />
            </div>
            <div>
              <label class="label">Date de naissance</label>
              <input type="date" v-model="form.birth" class="input" />
            </div>
            <div>
              <label class="label">Genre</label>
              <select v-model="form.gender" class="input">
                <option value="M">Homme</option>
                <option value="F">Femme</option>
                <option value="O">Autre</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-gray-100">
            <div>
              <label class="label">Adresse</label>
              <input v-model="form.adresse" class="input" placeholder="Adresse complète" />
            </div>
            <div>
              <label class="label">Wilaya</label>
              <select v-model="form.wilaya_id" class="input">
                <option :value="null">Non spécifié</option>
                <option v-for="w in wilayas" :key="w.id" :value="w.id">
                  {{ w.code }} - {{ w.wilaya }}
                </option>
              </select>
            </div>
            <div>
              <label class="label">Profession</label>
              <input v-model="form.profession" class="input" placeholder="Profession" />
            </div>
            <div>
               <label class="label">Assurance</label>
               <input v-model="form.assurance" class="input" />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label class="label">Tél 1</label>
              <input v-model="form.phone1" class="input" />
            </div>
             <div>
              <label class="label">Tél 2</label>
              <input v-model="form.phone2" class="input" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-5 pt-4 border-t border-gray-100">
            <div>
               <label class="label">Poids (kg)</label>
               <input type="number" v-model="form.weight" class="input" placeholder="ex: 75" />
            </div>
            <div>
               <label class="label">Taille (cm)</label>
               <input type="number" v-model="form.length" class="input" placeholder="ex: 175" />
            </div>
          </div>

          <div class="pt-4 border-t border-gray-100 space-y-4">
             <div>
               <label class="label mb-2">Tags (CTRL + Click pour sélections multiples)</label>
               <select v-model="form.tag_ids" multiple class="input h-32" size="5">
                 <option v-for="tag in availableTags" :key="tag.id" :value="tag.id">
                   {{ tag.tag }}
                 </option>
               </select>
               <p class="text-xs text-gray-500 mt-1">Maintenez la touche CTRL pour sélectionner plusieurs tags.</p>
             </div>

             <div>
              <label class="label">Antécédents Médicaux</label>
              <textarea v-model="form.history" rows="3" class="input" placeholder="Antécédents médicaux..."></textarea>
            </div>
             <div>
              <label class="label">Antécédents Chirurgicaux</label>
              <textarea v-model="form.surgery_history" rows="2" class="input" placeholder="Interventions chirurgicales..."></textarea>
            </div>
            <div>
              <label class="label">Allergies</label>
              <textarea v-model="form.allergy" rows="2" class="input" placeholder="Allergies connues..."></textarea>
            </div>
          </div>

          <div class="pt-4 border-t border-gray-100">
            <p class="label mb-3">Facteurs de Risque Cardiovasculaire</p>
            <div class="flex flex-wrap gap-4">
              <label v-for="risk in riskFactors" :key="risk.key" class="flex items-center space-x-2 cursor-pointer select-none p-2 rounded hover:bg-gray-50 border border-transparent hover:border-gray-200 transition">
                <input type="checkbox" v-model="(form as any)[risk.key]" class="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4" />
                <span class="text-sm text-gray-700">{{ risk.label }}</span>
              </label>
            </div>
          </div>

          <div class="flex justify-end gap-3 pt-6 border-t border-gray-100">
            <button type="button" @click="cancelEdit" class="btn-secondary">Annuler</button>
            <button type="submit" class="btn-primary">Enregistrer</button>
          </div>
        </form>

        <div v-else class="flex flex-col gap-8">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            <div class="flex items-start gap-3">
              <div class="p-2 bg-blue-50 text-blue-600 rounded-lg">
                 <Icon icon="mdi:briefcase-outline" class="w-5 h-5" />
              </div>
              <div>
                <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Profession</p>
                <p class="font-medium text-gray-900">{{ patient.profession || 'Non renseigné' }}</p>
              </div>
            </div>

            <div class="flex items-start gap-3">
               <div class="p-2 bg-orange-50 text-orange-600 rounded-lg">
                 <Icon icon="mdi:map-marker-outline" class="w-5 h-5" />
              </div>
              <div>
                <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Adresse</p>
                <p class="font-medium text-gray-900 truncate max-w-[150px]" :title="patient.adresse">
                  {{ patient.adresse || 'Non renseigné' }}
                  <span v-if="patient.wilaya" class="block text-xs text-gray-500">{{ patient.wilaya.wilaya }}</span>
                </p>
              </div>
            </div>

            <div class="flex items-start gap-3">
               <div class="p-2 bg-green-50 text-green-600 rounded-lg">
                 <Icon icon="mdi:weight-kilogram" class="w-5 h-5" />
              </div>
              <div>
                <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Poids</p>
                <p class="font-medium text-gray-900">{{ patient.weight ? `${patient.weight} kg` : '--' }}</p>
              </div>
            </div>

            <div class="flex items-start gap-3">
               <div class="p-2 bg-purple-50 text-purple-600 rounded-lg">
                 <Icon icon="mdi:human-male-height" class="w-5 h-5" />
              </div>
              <div>
                <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Taille</p>
                <p class="font-medium text-gray-900">{{ patient.length ? `${patient.length} cm` : '--' }}</p>
              </div>
            </div>

            <div class="flex items-start gap-3">
               <div class="p-2 bg-teal-50 text-teal-600 rounded-lg">
                 <Icon icon="mdi:calculator" class="w-5 h-5" />
              </div>
              <div>
                <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">IMC</p>
                <div class="flex items-center gap-2">
                  <p class="font-bold text-gray-900">{{ bmi || '--' }}</p>
                  <span v-if="bmi" class="text-[10px] px-1.5 py-0.5 rounded font-bold uppercase border"
                    :class="[getBmiLabel(bmi)?.color, 'bg-white border-current']">
                    {{ getBmiLabel(bmi)?.label }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <hr class="border-gray-100" />

          <div>
            <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2">
              <Icon icon="mdi:heart-pulse" class="w-4 h-4 text-red-500" />
              Facteurs de Risque
            </h3>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="risk in riskFactors"
                :key="risk.label"
                class="px-3 py-1.5 rounded-md text-xs border transition-all"
                :class="getRiskFactorClass(risk.key, patient)"
              >
                {{ risk.label }}
              </span>
            </div>
          </div>

          <hr class="border-gray-100" />

          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
             <div class="bg-gray-50 rounded-xl p-4 border border-gray-100">
              <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2">
                <Icon icon="mdi:clipboard-text-clock-outline" class="w-4 h-4 text-blue-500" />
                Antécédents Médicaux
              </h3>
              <p class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {{ patient.history || 'Aucun antécédent médical signalé.' }}
              </p>
            </div>

            <div class="bg-gray-50 rounded-xl p-4 border border-gray-100">
              <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2">
                <Icon icon="mdi:hospital-box-outline" class="w-4 h-4 text-indigo-500" />
                Antécédents Chir.
              </h3>
              <p class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {{ patient.surgery_history || 'Aucun antécédent chirurgical.' }}
              </p>
            </div>

            <div class="bg-gray-50 rounded-xl p-4 border border-gray-100">
              <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2">
                <Icon icon="mdi:alert-circle-outline" class="w-4 h-4 text-amber-500" />
                Allergies
              </h3>
              <p class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {{ patient.allergy || 'Aucune allergie connue.' }}
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@reference '../style.css';

.label {
  @apply block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5;
}
.input {
  @apply w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-gray-900 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-sm;
}
.btn-primary {
  @apply bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition shadow-sm hover:shadow focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2;
}
.btn-secondary {
  @apply bg-white text-gray-700 border border-gray-300 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition;
}
</style>


<!-- <script setup lang="ts"> -->
<!-- import { ref, watch, computed, onMounted } from 'vue' -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import { Icon } from '@iconify/vue' -->

<!-- const props = defineProps<{ -->
  <!-- patient: any -->
<!-- }>() -->

<!-- const emit = defineEmits(['refresh-patient']) -->

<!-- const patientStore = usePatientStore() -->
<!-- const isEditing = ref(false) -->
<!-- const availableTags = ref<{ id: number; tag: string }[]>([]) -->

<!-- // Load available tags for the edit form -->
<!-- onMounted(async () => { -->
  <!-- try { -->
    <!-- availableTags.value = await patientStore.loadTags?.() || [] -->
  <!-- } catch (e) { -->
    <!-- console.error('Failed to load tags', e) -->
  <!-- } -->
<!-- }) -->

<!-- // --- BMI Computation --- -->
<!-- const bmi = computed(() => { -->
  <!-- const weight = props.patient?.weight -->
  <!-- const heightCm = props.patient?.length -->
  <!-- if (!weight || !heightCm) return null -->
  <!-- const heightM = heightCm / 100 -->
  <!-- const value = weight / (heightM * heightM) -->
  <!-- return value.toFixed(1) -->
<!-- }) -->

<!-- const getBmiLabel = (value: string | null) => { -->
  <!-- if (!value) return null -->
  <!-- const num = parseFloat(value) -->
  <!-- if (num < 18.5) return { label: 'Insuffisance', color: 'text-blue-600' } -->
  <!-- if (num < 25) return { label: 'Normal', color: 'text-green-600' } -->
  <!-- if (num < 30) return { label: 'Surpoids', color: 'text-orange-600' } -->
  <!-- return { label: 'Obésité', color: 'text-red-600' } -->
<!-- } -->

<!-- // --- FORM --- -->
<!-- const form = ref({ -->
  <!-- first_name: '', -->
  <!-- last_name: '', -->
  <!-- birth: '', -->
  <!-- birth_place: '', -->
  <!-- gender: 'M', -->
  <!-- adresse: '', -->
  <!-- phone1: '', -->
  <!-- phone2: '', -->
  <!-- profession: '', -->
  <!-- assurance: '', -->
  <!-- weight: null as number | null, -->
  <!-- length: null as number | null, -->
  <!-- history: '', -->
  <!-- surgery_history: '', -->
  <!-- allergy: '', -->
  <!-- hypertension: false, -->
  <!-- diabete: false, -->
  <!-- dyslipidemia: false, -->
  <!-- smoker: false, -->
  <!-- sedentarity: false, -->
  <!-- heredity: false, -->
  <!-- obesity: false, -->
  <!-- tag_ids: [] as number[] // New field for editing tags -->
<!-- }) -->

<!-- const riskFactors = [ -->
  <!-- { key: 'hypertension', label: 'Hypertension' }, -->
  <!-- { key: 'diabete', label: 'Diabète' }, -->
  <!-- { key: 'dyslipidemia', label: 'Dyslipidémie' }, -->
  <!-- { key: 'obesity', label: 'Obésité' }, -->
  <!-- { key: 'smoker', label: 'Tabac' }, -->
  <!-- { key: 'sedentarity', label: 'Sédentarité' }, -->
  <!-- { key: 'heredity', label: 'Hérédité' } -->
<!-- ] as const -->

<!-- const getRiskFactorClass = (key: string, patient: any) => { -->
  <!-- return patient[key] -->
    <!-- ? 'bg-red-50 text-red-700 border-red-100 font-bold' -->
    <!-- : 'bg-gray-50 text-gray-400 border-gray-100 line-through opacity-60' -->
<!-- } -->

<!-- const hydrateForm = (p: any) => { -->
  <!-- if (!p) return -->
  <!-- Object.assign(form.value, { -->
    <!-- first_name: p.first_name || '', -->
    <!-- last_name: p.last_name || '', -->
    <!-- birth: p.birth || '', -->
    <!-- birth_place: p.birth_place || '', -->
    <!-- gender: p.gender || '', -->
    <!-- adresse: p.adresse || '', -->
    <!-- phone1: p.phone1 || '', -->
    <!-- phone2: p.phone2 || '', -->
    <!-- profession: p.profession || '', -->
    <!-- assurance: p.assurance || '', -->
    <!-- weight: p.weight || null, -->
    <!-- length: p.length || null, -->
    <!-- history: p.history || '', -->
    <!-- surgery_history: p.surgery_history || '', -->
    <!-- allergy: p.allergy || '', -->
    <!-- hypertension: !!p.hypertension, -->
    <!-- diabete: !!p.diabete, -->
    <!-- dyslipidemia: !!p.dyslipidemia, -->
    <!-- smoker: !!p.smoker, -->
    <!-- sedentarity: !!p.sedentarity, -->
    <!-- heredity: !!p.heredity, -->
    <!-- obesity: !!p.obesity, -->
    <!-- // Map patient.tags objects to array of IDs -->
    <!-- tag_ids: p.tags ? p.tags.map((t: any) => t.id) : [] -->
  <!-- }) -->
<!-- } -->

<!-- watch(() => props.patient, (p) => hydrateForm(p), { immediate: true }) -->

<!-- const startEdit = () => { -->
  <!-- hydrateForm(props.patient) -->
  <!-- isEditing.value = true -->
<!-- } -->

<!-- const cancelEdit = () => { -->
  <!-- isEditing.value = false -->
  <!-- hydrateForm(props.patient) -->
<!-- } -->

<!-- const submitEdit = async () => { -->
  <!-- if (!form.value.first_name || !form.value.last_name) { -->
    <!-- alert('First Name and Last Name are required.') -->
    <!-- return -->
  <!-- } -->

  <!-- try { -->
    <!-- await patientStore.updatePatient(props.patient.id, { ...form.value }) -->
    <!-- emit('refresh-patient') -->
    <!-- isEditing.value = false -->
  <!-- } catch (e) { -->
    <!-- console.error('Failed to update patient:', e) -->
    <!-- alert('Failed to save changes.') -->
  <!-- } -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div v-if="patient"> -->
    <!-- <div class="card bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"> -->

      <!-- <div class="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50"> -->
        <!-- <h2 class="text-lg font-bold text-gray-900 flex items-center gap-2"> -->
          <!-- <Icon icon="mdi:card-account-details-outline" class="w-5 h-5 text-indigo-600" /> -->
          <!-- Informations Médicales -->
        <!-- </h2> -->
        <!-- <button v-if="!isEditing" @click="startEdit" class="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition"> -->
          <!-- <Icon icon="mdi:pencil" class="w-4 h-4" /> Modifier -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div class="p-6"> -->

        <!-- <form v-if="isEditing" @submit.prevent="submitEdit" class="space-y-6"> -->
          <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-5"> -->
            <!-- <div> -->
              <!-- <label class="label">Prénom</label> -->
              <!-- <input v-model="form.first_name" required class="input" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Nom</label> -->
              <!-- <input v-model="form.last_name" required class="input" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Date de naissance</label> -->
              <!-- <input type="date" v-model="form.birth" class="input" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Genre</label> -->
              <!-- <select v-model="form.gender" class="input"> -->
                <!-- <option value="M">Homme</option> -->
                <!-- <option value="F">Femme</option> -->
                <!-- <option value="O">Autre</option> -->
              <!-- </select> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-gray-100"> -->
            <!-- <div> -->
              <!-- <label class="label">Adresse</label> -->
              <!-- <input v-model="form.adresse" class="input" placeholder="Adresse complète" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Profession</label> -->
              <!-- <input v-model="form.profession" class="input" placeholder="Profession" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Tél 1</label> -->
              <!-- <input v-model="form.phone1" class="input" /> -->
            <!-- </div> -->
             <!-- <div> -->
              <!-- <label class="label">Tél 2</label> -->
              <!-- <input v-model="form.phone2" class="input" /> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="grid grid-cols-2 gap-5 pt-4 border-t border-gray-100"> -->
            <!-- <div> -->
               <!-- <label class="label">Poids (kg)</label> -->
               <!-- <input type="number" v-model="form.weight" class="input" placeholder="ex: 75" /> -->
            <!-- </div> -->
            <!-- <div> -->
               <!-- <label class="label">Taille (cm)</label> -->
               <!-- <input type="number" v-model="form.length" class="input" placeholder="ex: 175" /> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="pt-4 border-t border-gray-100"> -->
            <!-- <label class="label mb-2">Tags</label> -->
            <!-- <div class="flex flex-wrap gap-3"> -->
              <!-- <label v-for="tag in availableTags" :key="tag.id" class="flex items-center space-x-2 cursor-pointer p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition"> -->
                <!-- <input type="checkbox" v-model="form.tag_ids" :value="tag.id" class="rounded text-indigo-600 focus:ring-indigo-500" /> -->
                <!-- <span class="text-sm text-gray-700">{{ tag.tag }}</span> -->
              <!-- </label> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="pt-4 border-t border-gray-100 space-y-4"> -->
             <!-- <div> -->
              <!-- <label class="label">Antécédents Médicaux</label> -->
              <!-- <textarea v-model="form.history" rows="3" class="input" placeholder="Antécédents médicaux..."></textarea> -->
            <!-- </div> -->
             <!-- <div> -->
              <!-- <label class="label">Antécédents Chirurgicaux</label> -->
              <!-- <textarea v-model="form.surgery_history" rows="2" class="input" placeholder="Interventions chirurgicales..."></textarea> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Allergies</label> -->
              <!-- <textarea v-model="form.allergy" rows="2" class="input" placeholder="Allergies connues..."></textarea> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="pt-4 border-t border-gray-100"> -->
            <!-- <p class="label mb-3">Facteurs de Risque Cardiovasculaire</p> -->
            <!-- <div class="flex flex-wrap gap-4"> -->
              <!-- <label v-for="risk in riskFactors" :key="risk.key" class="flex items-center space-x-2 cursor-pointer select-none p-2 rounded hover:bg-gray-50 border border-transparent hover:border-gray-200 transition"> -->
                <!-- <input type="checkbox" v-model="(form as any)[risk.key]" class="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4" /> -->
                <!-- <span class="text-sm text-gray-700">{{ risk.label }}</span> -->
              <!-- </label> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="flex justify-end gap-3 pt-6 border-t border-gray-100"> -->
            <!-- <button type="button" @click="cancelEdit" class="btn-secondary">Annuler</button> -->
            <!-- <button type="submit" class="btn-primary">Enregistrer</button> -->
          <!-- </div> -->
        <!-- </form> -->

        <!-- <div v-else class="flex flex-col gap-8"> -->
          <!-- <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6"> -->
            <!-- <div class="flex items-start gap-3"> -->
              <!-- <div class="p-2 bg-blue-50 text-blue-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:briefcase-outline" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Profession</p> -->
                <!-- <p class="font-medium text-gray-900">{{ patient.profession || 'Non renseigné' }}</p> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex items-start gap-3"> -->
               <!-- <div class="p-2 bg-orange-50 text-orange-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:map-marker-outline" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Adresse</p> -->
                <!-- <p class="font-medium text-gray-900 truncate max-w-[150px]" :title="patient.adresse">{{ patient.adresse || 'Non renseigné' }}</p> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex items-start gap-3"> -->
               <!-- <div class="p-2 bg-green-50 text-green-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:weight-kilogram" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Poids</p> -->
                <!-- <p class="font-medium text-gray-900">{{ patient.weight ? `${patient.weight} kg` : '--' }}</p> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex items-start gap-3"> -->
               <!-- <div class="p-2 bg-purple-50 text-purple-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:human-male-height" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Taille</p> -->
                <!-- <p class="font-medium text-gray-900">{{ patient.length ? `${patient.length} cm` : '--' }}</p> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex items-start gap-3"> -->
               <!-- <div class="p-2 bg-teal-50 text-teal-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:calculator" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">IMC</p> -->
                <!-- <div class="flex items-center gap-2"> -->
                  <!-- <p class="font-bold text-gray-900">{{ bmi || '--' }}</p> -->
                  <!-- <span v-if="bmi" class="text-[10px] px-1.5 py-0.5 rounded font-bold uppercase border" -->
                    <!-- :class="[getBmiLabel(bmi)?.color, 'bg-white border-current']"> -->
                    <!-- {{ getBmiLabel(bmi)?.label }} -->
                  <!-- </span> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <hr class="border-gray-100" /> -->

          <!-- <div> -->
            <!-- <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2"> -->
              <!-- <Icon icon="mdi:heart-pulse" class="w-4 h-4 text-red-500" /> -->
              <!-- Facteurs de Risque -->
            <!-- </h3> -->
            <!-- <div class="flex flex-wrap gap-2"> -->
              <!-- <span -->
                <!-- v-for="risk in riskFactors" -->
                <!-- :key="risk.label" -->
                <!-- class="px-3 py-1.5 rounded-md text-xs border transition-all" -->
                <!-- :class="getRiskFactorClass(risk.key, patient)" -->
              <!-- > -->
                <!-- {{ risk.label }} -->
              <!-- </span> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <hr class="border-gray-100" /> -->

          <!-- <div class="grid grid-cols-1 md:grid-cols-3 gap-8"> -->
             <!-- <div class="bg-gray-50 rounded-xl p-4 border border-gray-100"> -->
              <!-- <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2"> -->
                <!-- <Icon icon="mdi:clipboard-text-clock-outline" class="w-4 h-4 text-blue-500" /> -->
                <!-- Antécédents Médicaux -->
              <!-- </h3> -->
              <!-- <p class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed"> -->
                <!-- {{ patient.history || 'Aucun antécédent médical signalé.' }} -->
              <!-- </p> -->
            <!-- </div> -->

            <!-- <div class="bg-gray-50 rounded-xl p-4 border border-gray-100"> -->
              <!-- <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2"> -->
                <!-- <Icon icon="mdi:hospital-box-outline" class="w-4 h-4 text-indigo-500" /> -->
                <!-- Antécédents Chir. -->
              <!-- </h3> -->
              <!-- <p class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed"> -->
                <!-- {{ patient.surgery_history || 'Aucun antécédent chirurgical.' }} -->
              <!-- </p> -->
            <!-- </div> -->

            <!-- <div class="bg-gray-50 rounded-xl p-4 border border-gray-100"> -->
              <!-- <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2"> -->
                <!-- <Icon icon="mdi:alert-circle-outline" class="w-4 h-4 text-amber-500" /> -->
                <!-- Allergies -->
              <!-- </h3> -->
              <!-- <p class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed"> -->
                <!-- {{ patient.allergy || 'Aucune allergie connue.' }} -->
              <!-- </p> -->
            <!-- </div> -->
          <!-- </div> -->

        <!-- </div> -->
      <!-- </div> -->
    <!-- </div> -->
  <!-- </div> -->
<!-- </template> -->

<!-- <style scoped> -->
<!-- @reference '../style.css'; -->

<!-- .label { -->
  <!-- @apply block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5; -->
<!-- } -->
<!-- .input { -->
  <!-- @apply w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-gray-900 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-sm; -->
<!-- } -->
<!-- .btn-primary { -->
  <!-- @apply bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition shadow-sm hover:shadow focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2; -->
<!-- } -->
<!-- .btn-secondary { -->
  <!-- @apply bg-white text-gray-700 border border-gray-300 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition; -->
<!-- } -->
<!-- </style> -->



<!-- <script setup lang="ts"> -->
<!-- import { ref, watch, computed } from 'vue' -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import { Icon } from '@iconify/vue' -->

<!-- const props = defineProps<{ -->
  <!-- patient: any -->
<!-- }>() -->

<!-- // 1. Define the emit -->
<!-- const emit = defineEmits(['refresh-patient']) -->

<!-- const patientStore = usePatientStore() -->
<!-- const isEditing = ref(false) -->

<!-- // --- BMI Computation --- -->
<!-- const bmi = computed(() => { -->
  <!-- const weight = props.patient?.weight -->
  <!-- const heightCm = props.patient?.length -->
  <!-- if (!weight || !heightCm) return null -->
  <!-- const heightM = heightCm / 100 -->
  <!-- const value = weight / (heightM * heightM) -->
  <!-- return value.toFixed(1) -->
<!-- }) -->

<!-- const getBmiLabel = (value: string | null) => { -->
  <!-- if (!value) return null -->
  <!-- const num = parseFloat(value) -->
  <!-- if (num < 18.5) return { label: 'Insuffisance', color: 'text-blue-600' } -->
  <!-- if (num < 25) return { label: 'Normal', color: 'text-green-600' } -->
  <!-- if (num < 30) return { label: 'Surpoids', color: 'text-orange-600' } -->
  <!-- return { label: 'Obésité', color: 'text-red-600' } -->
<!-- } -->

<!-- // --- FORM --- -->
<!-- const form = ref({ -->
  <!-- first_name: '', -->
  <!-- last_name: '', -->
  <!-- birth: '', -->
  <!-- birth_place: '', -->
  <!-- gender: 'M', -->
  <!-- adresse: '', -->
  <!-- phone1: '', -->
  <!-- phone2: '', -->
  <!-- profession: '', -->
  <!-- assurance: '', -->
  <!-- weight: null as number | null, -->
  <!-- length: null as number | null, -->
  <!-- history: '', -->
  <!-- surgery_history: '', -->
  <!-- allergy: '', -->
  <!-- hypertension: false, -->
  <!-- diabete: false, -->
  <!-- dyslipidemia: false, -->
  <!-- smoker: false, -->
  <!-- sedentarity: false, -->
  <!-- heredity: false, -->
  <!-- obesity: false, -->
<!-- }) -->

<!-- const riskFactors = [ -->
  <!-- { key: 'hypertension', label: 'Hypertension' }, -->
  <!-- { key: 'diabete', label: 'Diabète' }, -->
  <!-- { key: 'dyslipidemia', label: 'Dyslipidémie' }, -->
  <!-- { key: 'obesity', label: 'Obésité' }, -->
  <!-- { key: 'smoker', label: 'Tabac' }, -->
  <!-- { key: 'sedentarity', label: 'Sédentarité' }, -->
  <!-- { key: 'heredity', label: 'Hérédité' } -->
<!-- ] as const -->

<!-- const getRiskFactorClass = (key: string, patient: any) => { -->
  <!-- return patient[key] -->
    <!-- ? 'bg-red-50 text-red-700 border-red-100 font-bold' -->
    <!-- : 'bg-gray-50 text-gray-400 border-gray-100 line-through opacity-60' -->
<!-- } -->

<!-- const hydrateForm = (p: any) => { -->
  <!-- if (!p) return -->
  <!-- Object.assign(form.value, { -->
    <!-- first_name: p.first_name || '', -->
    <!-- last_name: p.last_name || '', -->
    <!-- birth: p.birth || '', -->
    <!-- birth_place: p.birth_place || '', -->
    <!-- gender: p.gender || '', -->
    <!-- adresse: p.adresse || '', -->
    <!-- phone1: p.phone1 || '', -->
    <!-- phone2: p.phone2 || '', -->
    <!-- profession: p.profession || '', -->
    <!-- assurance: p.assurance || '', -->
    <!-- weight: p.weight || null, -->
    <!-- length: p.length || null, -->
    <!-- history: p.history || '', -->
    <!-- surgery_history: p.surgery_history || '', -->
    <!-- allergy: p.allergy || '', -->
    <!-- hypertension: !!p.hypertension, -->
    <!-- diabete: !!p.diabete, -->
    <!-- dyslipidemia: !!p.dyslipidemia, -->
    <!-- smoker: !!p.smoker, -->
    <!-- sedentarity: !!p.sedentarity, -->
    <!-- heredity: !!p.heredity, -->
    <!-- obesity: !!p.obesity, -->
  <!-- }) -->
<!-- } -->

<!-- watch(() => props.patient, (p) => hydrateForm(p), { immediate: true }) -->

<!-- const startEdit = () => { -->
  <!-- hydrateForm(props.patient) -->
  <!-- isEditing.value = true -->
<!-- } -->

<!-- const cancelEdit = () => { -->
  <!-- isEditing.value = false -->
  <!-- hydrateForm(props.patient) -->
<!-- } -->

<!-- const submitEdit = async () => { -->
  <!-- if (!form.value.first_name || !form.value.last_name) { -->
    <!-- alert('First Name and Last Name are required.') -->
    <!-- return -->
  <!-- } -->

  <!-- try { -->
    <!-- await patientStore.updatePatient(props.patient.id, { ...form.value }) -->

    <!-- // 2. Emit refresh event so parent re-fetches data -->
    <!-- emit('refresh-patient') -->

    <!-- isEditing.value = false -->
  <!-- } catch (e) { -->
    <!-- console.error('Failed to update patient:', e) -->
    <!-- alert('Failed to save changes.') -->
  <!-- } -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div v-if="patient"> -->
    <!-- <div class="card bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"> -->

      <!-- <div class="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50"> -->
        <!-- <h2 class="text-lg font-bold text-gray-900 flex items-center gap-2"> -->
          <!-- <Icon icon="mdi:card-account-details-outline" class="w-5 h-5 text-indigo-600" /> -->
          <!-- Informations Médicales -->
        <!-- </h2> -->
        <!-- <button v-if="!isEditing" @click="startEdit" class="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition"> -->
          <!-- <Icon icon="mdi:pencil" class="w-4 h-4" /> Modifier -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div class="p-6"> -->

        <!-- <form v-if="isEditing" @submit.prevent="submitEdit" class="space-y-6"> -->
          <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-5"> -->
            <!-- <div> -->
              <!-- <label class="label">Prénom</label> -->
              <!-- <input v-model="form.first_name" required class="input" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Nom</label> -->
              <!-- <input v-model="form.last_name" required class="input" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Date de naissance</label> -->
              <!-- <input type="date" v-model="form.birth" class="input" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Genre</label> -->
              <!-- <select v-model="form.gender" class="input"> -->
                <!-- <option value="M">Homme</option> -->
                <!-- <option value="F">Femme</option> -->
                <!-- <option value="O">Autre</option> -->
              <!-- </select> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-gray-100"> -->
            <!-- <div> -->
              <!-- <label class="label">Adresse</label> -->
              <!-- <input v-model="form.adresse" class="input" placeholder="Adresse complète" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Profession</label> -->
              <!-- <input v-model="form.profession" class="input" placeholder="Profession" /> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Tél 1</label> -->
              <!-- <input v-model="form.phone1" class="input" /> -->
            <!-- </div> -->
             <!-- <div> -->
              <!-- <label class="label">Tél 2</label> -->
              <!-- <input v-model="form.phone2" class="input" /> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="grid grid-cols-2 gap-5 pt-4 border-t border-gray-100"> -->
            <!-- <div> -->
               <!-- <label class="label">Poids (kg)</label> -->
               <!-- <input type="number" v-model="form.weight" class="input" placeholder="ex: 75" /> -->
            <!-- </div> -->
            <!-- <div> -->
               <!-- <label class="label">Taille (cm)</label> -->
               <!-- <input type="number" v-model="form.length" class="input" placeholder="ex: 175" /> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="pt-4 border-t border-gray-100 space-y-4"> -->
             <!-- <div> -->
              <!-- <label class="label">Antécédents Médicaux</label> -->
              <!-- <textarea v-model="form.history" rows="3" class="input" placeholder="Antécédents médicaux..."></textarea> -->
            <!-- </div> -->
             <!-- <div> -->
              <!-- <label class="label">Antécédents Chirurgicaux</label> -->
              <!-- <textarea v-model="form.surgery_history" rows="2" class="input" placeholder="Interventions chirurgicales..."></textarea> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="label">Allergies</label> -->
              <!-- <textarea v-model="form.allergy" rows="2" class="input" placeholder="Allergies connues..."></textarea> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="pt-4 border-t border-gray-100"> -->
            <!-- <p class="label mb-3">Facteurs de Risque Cardiovasculaire</p> -->
            <!-- <div class="flex flex-wrap gap-4"> -->
              <!-- <label v-for="risk in riskFactors" :key="risk.key" class="flex items-center space-x-2 cursor-pointer select-none p-2 rounded hover:bg-gray-50 border border-transparent hover:border-gray-200 transition"> -->
                <!-- <input type="checkbox" v-model="(form as any)[risk.key]" class="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4" /> -->
                <!-- <span class="text-sm text-gray-700">{{ risk.label }}</span> -->
              <!-- </label> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <div class="flex justify-end gap-3 pt-6 border-t border-gray-100"> -->
            <!-- <button type="button" @click="cancelEdit" class="btn-secondary">Annuler</button> -->
            <!-- <button type="submit" class="btn-primary">Enregistrer</button> -->
          <!-- </div> -->
        <!-- </form> -->

        <!-- <div v-else class="flex flex-col gap-8"> -->

          <!-- <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6"> -->
            <!-- <div class="flex items-start gap-3"> -->
              <!-- <div class="p-2 bg-blue-50 text-blue-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:briefcase-outline" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Profession</p> -->
                <!-- <p class="font-medium text-gray-900">{{ patient.profession || 'Non renseigné' }}</p> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex items-start gap-3"> -->
               <!-- <div class="p-2 bg-orange-50 text-orange-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:map-marker-outline" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Adresse</p> -->
                <!-- <p class="font-medium text-gray-900 truncate max-w-[150px]" :title="patient.adresse">{{ patient.adresse || 'Non renseigné' }}</p> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex items-start gap-3"> -->
               <!-- <div class="p-2 bg-green-50 text-green-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:weight-kilogram" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Poids</p> -->
                <!-- <p class="font-medium text-gray-900">{{ patient.weight ? `${patient.weight} kg` : '--' }}</p> -->
              <!-- </div> -->
            <!-- </div> -->

             <!-- <div class="flex items-start gap-3"> -->
               <!-- <div class="p-2 bg-purple-50 text-purple-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:human-male-height" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">Taille</p> -->
                <!-- <p class="font-medium text-gray-900">{{ patient.length ? `${patient.length} cm` : '--' }}</p> -->
              <!-- </div> -->
            <!-- </div> -->

             <!-- <div class="flex items-start gap-3"> -->
               <!-- <div class="p-2 bg-teal-50 text-teal-600 rounded-lg"> -->
                 <!-- <Icon icon="mdi:calculator" class="w-5 h-5" /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <p class="text-xs text-gray-500 uppercase font-semibold tracking-wider">IMC</p> -->
                <!-- <div class="flex items-center gap-2"> -->
                  <!-- <p class="font-bold text-gray-900">{{ bmi || '--' }}</p> -->
                  <!-- <span v-if="bmi" class="text-[10px] px-1.5 py-0.5 rounded font-bold uppercase border" -->
                    <!-- :class="[getBmiLabel(bmi)?.color, 'bg-white border-current']"> -->
                    <!-- {{ getBmiLabel(bmi)?.label }} -->
                  <!-- </span> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <hr class="border-gray-100" /> -->

          <!-- <div> -->
            <!-- <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-4 flex items-center gap-2"> -->
              <!-- <Icon icon="mdi:heart-pulse" class="w-4 h-4 text-red-500" /> -->
              <!-- Facteurs de Risque -->
            <!-- </h3> -->
            <!-- <div class="flex flex-wrap gap-2"> -->
              <!-- <span -->
                <!-- v-for="risk in riskFactors" -->
                <!-- :key="risk.label" -->
                <!-- class="px-3 py-1.5 rounded-md text-xs border transition-all" -->
                <!-- :class="getRiskFactorClass(risk.key, patient)" -->
              <!-- > -->
                <!-- {{ risk.label }} -->
              <!-- </span> -->
            <!-- </div> -->
          <!-- </div> -->

          <!-- <hr class="border-gray-100" /> -->

          <!-- <div class="grid grid-cols-1 md:grid-cols-3 gap-8"> -->
             <!-- <div class="bg-gray-50 rounded-xl p-4 border border-gray-100"> -->
              <!-- <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2"> -->
                <!-- <Icon icon="mdi:clipboard-text-clock-outline" class="w-4 h-4 text-blue-500" /> -->
                <!-- Antécédents Médicaux -->
              <!-- </h3> -->
              <!-- <p class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed"> -->
                <!-- {{ patient.history || 'Aucun antécédent médical signalé.' }} -->
              <!-- </p> -->
            <!-- </div> -->

            <!-- <div class="bg-gray-50 rounded-xl p-4 border border-gray-100"> -->
              <!-- <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2"> -->
                <!-- <Icon icon="mdi:hospital-box-outline" class="w-4 h-4 text-indigo-500" /> -->
                <!-- Antécédents Chir. -->
              <!-- </h3> -->
              <!-- <p class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed"> -->
                <!-- {{ patient.surgery_history || 'Aucun antécédent chirurgical.' }} -->
              <!-- </p> -->
            <!-- </div> -->

            <!-- <div class="bg-gray-50 rounded-xl p-4 border border-gray-100"> -->
              <!-- <h3 class="text-sm font-bold text-gray-900 uppercase tracking-wide mb-3 flex items-center gap-2"> -->
                <!-- <Icon icon="mdi:alert-circle-outline" class="w-4 h-4 text-amber-500" /> -->
                <!-- Allergies -->
              <!-- </h3> -->
              <!-- <p class="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed"> -->
                <!-- {{ patient.allergy || 'Aucune allergie connue.' }} -->
              <!-- </p> -->
            <!-- </div> -->
          <!-- </div> -->

        <!-- </div> -->
      <!-- </div> -->
    <!-- </div> -->
  <!-- </div> -->
<!-- </template> -->

<!-- <style scoped> -->
<!-- @reference '../style.css'; -->

<!-- .label { -->
  <!-- @apply block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5; -->
<!-- } -->
<!-- .input { -->
  <!-- @apply w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-gray-900 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-sm; -->
<!-- } -->
<!-- .btn-primary { -->
  <!-- @apply bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition shadow-sm hover:shadow focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2; -->
<!-- } -->
<!-- .btn-secondary { -->
  <!-- @apply bg-white text-gray-700 border border-gray-300 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition; -->
<!-- } -->
<!-- </style> -->
