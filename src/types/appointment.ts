// src/types/appointment.ts
// Type definitions for Appointment model, matching backend (FastAPI/SQLAlchemy).
// Use in stores/components for type safety (e.g., API responses, forms).

export interface Appointment {
  id: number // Primary key (int)
  patient_id: string // UUID string (ForeignKey to patients.id)
  appointment_datetime: string // ISO datetime string (e.g., '2025-10-25T10:00:00Z')
  emergency: boolean // Default false
  confirmed_at: string | null // ISO datetime or null
  consultation: boolean // Default true
  EKG: boolean // ECG test, default false (maps to frontend 'ecg')
  echography: boolean // Echo test, default false (maps to frontend 'echo')
  ABPM: boolean // Default false (maps to frontend 'abpm')
  Holter: boolean // Default false (add to frontend if needed)
  tsa: boolean
  mi: boolean
  stress_test: boolean // Default false (maps to frontend 'stressTest')
  paid: number // Default 0

  // Timestamps (from TimeStampMixin)
  created_at: string // ISO datetime
  updated_at: string // ISO datetime

  // Optional relationship (fetched via /patients/{id}/appointments or joined)
  patient?: {
    id: string
    first_name: string
    last_name: string
    name?: string // Frontend-computed: `${first_name} ${last_name}`
  }
}

// Frontend-friendly type (with computed name, mapped booleans)
export interface AppointmentFrontend
  extends Omit<Appointment, 'EKG' | 'echography' | 'ABPM' | 'stress_test'> {
  ecg: boolean // Maps to EKG
  echo: boolean // Maps to echography
  abpm: boolean // Maps to ABPM
  stressTest: boolean // Maps to stress_test
  patientName: string // Computed full name
}

// API response wrapper for lists (from backend)
export interface AppointmentListResponse {
  appointments: Appointment[] // Array of appointments
  total: number // Total count for pagination
  page: number // Current page
  page_size: number // Items per page
}

// For creating/updating (exclude read-only like id, timestamps)
export type AppointmentCreate = Omit<Appointment, 'id' | 'created_at' | 'updated_at'>
