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
 //     console.log('Sending login:', { username, password })
      const response = await axios.post(
        '/token',
        new URLSearchParams({ username, password }),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      )
      console.log('Login response:', response.data)
      const { access_token, token_type, user: userData } = response.data
      localStorage.setItem('access_token', access_token)
      localStorage.setItem('authUser', JSON.stringify(userData))
      user.value = userData
      isLoggedIn.value = true  // Explicitly set

    } catch (error) {
      console.error('Login failed:', error.response?.data || error)
      throw error
    }
  }


async function logout(): Promise<void> {
  // Remove the try-catch for DELETE - not needed
  user.value = null
  isLoggedIn.value = false
  localStorage.removeItem('access_token')
  localStorage.removeItem('authUser')
}



  // async function logout(): Promise<void> {
  //   try {
  //     await axios.delete('/token')
  //   } catch (error) {
  //     console.error('Logout error:', error)
  //   } finally {
  //     user.value = null
  //     isLoggedIn.value = false
  //     localStorage.removeItem('access_token')
  //     localStorage.removeItem('authUser')
  //   }
  // }


function loadFromStorage(): void {
  const token = localStorage.getItem('access_token')
  const storedUserStr = localStorage.getItem('authUser')
  console.log('Loading from storage: token exists?', !!token, 'storedUserStr:', storedUserStr)  // Debug log
  if (token && storedUserStr && storedUserStr !== 'undefined' && storedUserStr !== 'null') {
    try {
      const storedUser = JSON.parse(storedUserStr)
      if (storedUser && typeof storedUser === 'object') {  // Extra validation
        user.value = storedUser
        isLoggedIn.value = true
        console.log('Loaded user successfully:', storedUser)
      } else {
        throw new Error('Invalid user object')
      }
    } catch (error) {
      console.warn('Invalid stored user data, clearing:', error)
      logout()  // Clear if invalid
    }
  } else {
    console.log('No valid token/user in storage, logging out')
    logout()
  }
}



  return { user, isLoggedIn, login, logout, loadFromStorage }
}, {
  persist: true  // This auto-persists the entire store to localStorage
})
