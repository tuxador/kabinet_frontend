<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'
import AppBar from '../components/AppBar.vue'
import { Icon } from '@iconify/vue'
import axios from 'axios'
import { toast } from 'vue3-toastify'

const authStore = useAuthStore()
const router = useRouter()

// --- User Management State (Admin Only) ---
const users = ref<any[]>([])
const loadingUsers = ref(false)
const showUserModal = ref(false)
const isEditing = ref(false)

// Form for Add/Edit User
const userForm = ref({
  id: null as number | null,
  username: '',
  email: '',
  full_name: '',
  password: '', // Only sent if changed/new
  is_doctor: false,
  is_admin: false,
  is_active: true
})

// --- Computed ---
const isAdmin = computed(() => authStore.user?.is_admin)

// --- Lifecycle ---
onMounted(() => {
  if (isAdmin.value) {
    fetchUsers()
  }
})

// --- Actions ---
const logout = () => {
  authStore.logout()
  router.push('/login')
}

const fetchUsers = async () => {
  loadingUsers.value = true
  try {
    const res = await axios.get('/users/', { params: { page: 1, page_size: 100 } })
    users.value = res.data.users
  } catch (error) {
    console.error('Failed to fetch users', error)
    toast.error('Erreur chargement utilisateurs')
  } finally {
    loadingUsers.value = false
  }
}

// Reset form
const resetForm = () => {
  userForm.value = {
    id: null,
    username: '',
    email: '',
    full_name: '',
    password: '',
    is_doctor: false,
    is_admin: false,
    is_active: true
  }
}

const openAddUser = () => {
  isEditing.value = false
  resetForm()
  showUserModal.value = true
}

const openEditUser = (user: any) => {
  isEditing.value = true
  userForm.value = {
    id: user.id,
    username: user.username,
    email: user.email,
    full_name: user.full_name || '',
    password: '', // Leave empty to keep existing
    is_doctor: user.is_doctor,
    is_admin: user.is_admin,
    is_active: user.is_active
  }
  showUserModal.value = true
}

const submitUser = async () => {
  try {
    const payload: any = { ...userForm.value }

    // Remove password if empty in edit mode to avoid overwriting
    if (isEditing.value && !payload.password) {
      delete payload.password
    }

    if (isEditing.value && payload.id) {
      await axios.put(`/users/${payload.id}`, payload)
      toast.success('Utilisateur mis à jour')
    } else {
      if (!payload.password) {
        toast.warn('Le mot de passe est requis pour la création')
        return
      }
      await axios.post('/users/', payload)
      toast.success('Utilisateur créé')
    }
    showUserModal.value = false
    fetchUsers()
  } catch (error: any) {
    console.error(error)
    toast.error('Erreur: ' + (error.response?.data?.detail || 'Une erreur est survenue'))
  }
}

const deleteUser = async (id: number) => {
  if (!confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) return
  try {
    await axios.delete(`/users/${id}`)
    toast.success('Utilisateur supprimé')
    fetchUsers()
  } catch (error) {
    console.error(error)
    toast.error('Erreur lors de la suppression')
  }
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex flex-col">
    <AppBar />

    <main class="flex-grow container mx-auto py-8 px-4">

      <div class="max-w-4xl mx-auto">
        <div class="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mb-8">
          <div class="bg-cyan-600 h-32 relative">
            <div class="absolute -bottom-12 left-8">
              <div class="h-24 w-24 rounded-full bg-white p-1 shadow-md">
                <div class="h-full w-full rounded-full bg-cyan-100 flex items-center justify-center text-cyan-600 text-3xl font-bold">
                  {{ authStore.user?.username?.charAt(0).toUpperCase() }}
                </div>
              </div>
            </div>
          </div>
          <div class="pt-16 pb-8 px-8 flex justify-between items-start">
            <div>
              <h1 class="text-2xl font-bold text-gray-900">{{ authStore.user?.full_name || authStore.user?.username }}</h1>
              <p class="text-gray-500">{{ authStore.user?.email }}</p>
              <div class="mt-3 flex gap-2">
                <span v-if="authStore.user?.is_admin" class="px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-bold uppercase tracking-wide border border-purple-200">
                  Administrateur
                </span>
                <span v-if="authStore.user?.is_doctor" class="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold uppercase tracking-wide border border-blue-200">
                  Médecin
                </span>
                <span v-if="!authStore.user?.is_doctor && !authStore.user?.is_admin" class="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-bold uppercase tracking-wide border border-gray-200">
                  Staff
                </span>
              </div>
            </div>
            <button
              @click="logout"
              class="flex items-center gap-2 px-4 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors font-medium text-sm"
            >
              <Icon icon="mdi:logout" class="w-5 h-5" />
              Déconnexion
            </button>
          </div>
        </div>

        <div v-if="isAdmin" class="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
            <h2 class="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Icon icon="mdi:security" class="text-gray-500"/>
              Gestion des Utilisateurs
            </h2>
            <button
              @click="openAddUser"
              class="flex items-center gap-2 bg-cyan-600 text-white px-4 py-2 rounded-lg hover:bg-cyan-700 transition shadow-sm text-sm font-medium"
            >
              <Icon icon="mdi:account-plus" class="w-5 h-5" />
              Ajouter
            </button>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="text-xs font-bold text-gray-500 uppercase bg-gray-50 border-b border-gray-200">
                  <th class="px-6 py-3">Utilisateur</th>
                  <th class="px-6 py-3">Rôles</th>
                  <th class="px-6 py-3">Statut</th>
                  <th class="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                <tr v-for="u in users" :key="u.id" class="hover:bg-gray-50/50">
                  <td class="px-6 py-4">
                    <div class="font-medium text-gray-900">{{ u.full_name || '—' }}</div>
                    <div class="text-sm text-gray-500">{{ u.username }} ({{ u.email }})</div>
                  </td>
                  <td class="px-6 py-4">
                    <div class="flex gap-1">
                      <span v-if="u.is_admin" class="w-2 h-2 rounded-full bg-purple-500" title="Admin"></span>
                      <span v-if="u.is_doctor" class="w-2 h-2 rounded-full bg-blue-500" title="Doctor"></span>
                      <span v-if="!u.is_admin && !u.is_doctor" class="text-xs text-gray-400">Assistant</span>
                    </div>
                  </td>
                  <td class="px-6 py-4">
                    <span v-if="u.is_active" class="text-green-600 text-xs font-bold bg-green-50 px-2 py-1 rounded-full border border-green-100">Actif</span>
                    <span v-else class="text-red-600 text-xs font-bold bg-red-50 px-2 py-1 rounded-full border border-red-100">Inactif</span>
                  </td>
                  <td class="px-6 py-4 text-right">
                    <div class="flex justify-end gap-2">
                      <button @click="openEditUser(u)" class="p-1.5 text-indigo-600 bg-indigo-50 rounded hover:bg-indigo-100">
                        <Icon icon="mdi:pencil" class="w-4 h-4" />
                      </button>
                      <button @click="deleteUser(u.id)" class="p-1.5 text-red-600 bg-red-50 rounded hover:bg-red-100" :disabled="u.id === authStore.user.id">
                        <Icon icon="mdi:trash-can" class="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="users.length === 0 && !loadingUsers">
                  <td colspan="4" class="px-6 py-8 text-center text-gray-500">Aucun utilisateur trouvé.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>

    <teleport to="body">
      <div v-if="showUserModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4" @click.self="showUserModal = false">
        <div class="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
          <div class="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <h3 class="text-lg font-bold text-gray-800">{{ isEditing ? 'Modifier Utilisateur' : 'Nouvel Utilisateur' }}</h3>
            <button @click="showUserModal = false" class="text-gray-400 hover:text-gray-600">
              <Icon icon="mdi:close" class="w-6 h-6" />
            </button>
          </div>

          <form @submit.prevent="submitUser" class="p-6 space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Nom d'utilisateur</label>
                <input v-model="userForm.username" type="text" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-none" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Nom complet</label>
                <input v-model="userForm.full_name" type="text" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-none" />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input v-model="userForm.email" type="email" required class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-none" />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">
                Mot de passe
                <span v-if="isEditing" class="text-xs text-gray-400 font-normal">(Laisser vide pour ne pas changer)</span>
              </label>
              <input v-model="userForm.password" type="password" :required="!isEditing" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-none" />
            </div>

            <div class="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3">
              <label class="font-bold text-xs text-gray-500 uppercase">Rôles & Permissions</label>

              <div class="flex items-center justify-between">
                <span class="text-sm text-gray-700">Médecin (Accès complet patients)</span>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" v-model="userForm.is_doctor" class="sr-only peer">
                  <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div class="flex items-center justify-between">
                <span class="text-sm text-gray-700">Administrateur (Gestion utilisateurs)</span>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" v-model="userForm.is_admin" class="sr-only peer">
                  <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>

              <div class="flex items-center justify-between pt-2 border-t border-gray-200">
                <span class="text-sm text-gray-700">Compte Actif</span>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" v-model="userForm.is_active" class="sr-only peer">
                  <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                </label>
              </div>
            </div>

            <div class="flex justify-end gap-3 pt-4">
              <button type="button" @click="showUserModal = false" class="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium">Annuler</button>
              <button type="submit" class="px-6 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 font-medium shadow-sm">Enregistrer</button>
            </div>
          </form>
        </div>
      </div>
    </teleport>
  </div>
</template>



<!-- <script setup lang="ts"> -->
<!-- import { useAuthStore } from '../stores/auth' -->
<!-- import { useRouter } from 'vue-router' -->

<!-- const authStore = useAuthStore() -->
<!-- const router = useRouter() -->

<!-- const logout = () => { -->
  <!-- authStore.logout() -->
  <!-- router.push('/login') -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8"> -->
    <!-- <div v-if="authStore.user" class="max-w-md mx-auto bg-white shadow-md rounded-lg p-8"> -->
      <!-- <h1 class="text-3xl font-bold text-gray-900 mb-6">User Profile</h1> -->
      <!-- <div class="space-y-4"> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Name</label> -->
          <!-- <p class="text-gray-900">{{ authStore.user.name }}</p> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Email</label> -->
          <!-- <p class="text-gray-900">{{ authStore.user.email }}</p> -->
        <!-- </div> -->
        <!-- <div> -->
          <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Role</label> -->
          <!-- <p class="text-gray-900">{{ authStore.user.role }}</p> -->
        <!-- </div> -->
        <!-- <button -->
          <!-- @click="logout" -->
          <!-- class="w-full mt-6 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors" -->
        <!-- > -->
          <!-- Logout -->
        <!-- </button> -->
      <!-- </div> -->
    <!-- </div> -->
    <!-- <div v-else class="text-center py-12"> -->
      <!-- <p class="text-gray-500">No user data. <router-link to="/login" class="text-indigo-600 hover:text-indigo-500">Login</router-link></p> -->
    <!-- </div> -->
  <!-- </div> -->
<!-- </template> -->
