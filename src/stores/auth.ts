// src/stores/auth.ts (updated loadFromStorage with safe parse)
import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from 'axios'

export interface User {
  id: number
  username: string
  email: string
  is_doctor: boolean
  full_name: string
  is_active: boolean
  is_admin: boolean
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isLoggedIn = ref(false)

  async function login(username: string, password: string): Promise<void> {
    try {
      console.log('Sending login:', { username, password })
      const response = await axios.post(
        '/token',
        new URLSearchParams({ username, password }),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      )
      console.log('Login response:', response.data)
      const { access_token, token_type, user: userData } = response.data
      user.value = userData
      isLoggedIn.value = true
      localStorage.setItem('access_token', access_token)
      localStorage.setItem('authUser', JSON.stringify(userData))
    } catch (error) {
      console.error('Login failed:', error.response?.data || error)
      throw error
    }
  }

  async function logout(): Promise<void> {
    try {
      await axios.delete('/token')
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      user.value = null
      isLoggedIn.value = false
      localStorage.removeItem('access_token')
      localStorage.removeItem('authUser')
    }
  }

  function loadFromStorage(): void {
    const token = localStorage.getItem('access_token')
    const storedUserStr = localStorage.getItem('authUser')
    if (token && storedUserStr && storedUserStr !== 'undefined' && storedUserStr !== 'null') {
      try {
        const storedUser = JSON.parse(storedUserStr)
        user.value = storedUser
        isLoggedIn.value = true
      } catch (error) {
        console.warn('Invalid stored user data, clearing:', error)
        localStorage.removeItem('authUser')
      }
    } else {
      // Clear invalid data
      localStorage.removeItem('authUser')
    }
  }

  return { user, isLoggedIn, login, logout, loadFromStorage }
}, {
  persist: true  // This auto-persists the entire store to localStorage
})
