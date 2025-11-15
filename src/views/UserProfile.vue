<script setup lang="ts">
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'

const authStore = useAuthStore()
const router = useRouter()

const logout = () => {
  authStore.logout()
  router.push('/login')
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
    <div v-if="authStore.user" class="max-w-md mx-auto bg-white shadow-md rounded-lg p-8">
      <h1 class="text-3xl font-bold text-gray-900 mb-6">User Profile</h1>
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
          <p class="text-gray-900">{{ authStore.user.name }}</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <p class="text-gray-900">{{ authStore.user.email }}</p>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Role</label>
          <p class="text-gray-900">{{ authStore.user.role }}</p>
        </div>
        <button
          @click="logout"
          class="w-full mt-6 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
        >
          Logout
        </button>
      </div>
    </div>
    <div v-else class="text-center py-12">
      <p class="text-gray-500">No user data. <router-link to="/login" class="text-indigo-600 hover:text-indigo-500">Login</router-link></p>
    </div>
  </div>
</template>
