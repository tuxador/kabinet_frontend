import type { Appointment } from '../stores/appointment'
import type { Patient } from '../stores/patient'  // Updated types

// Initial patients data (loaded into store)
export const initialPatients: Patient[] = [
  {
    id: 1,
    name: 'John Doe',
    demographics: {
      dob: '1980-05-15T00:00:00Z',
      gender: 'Male',
      address: '123 Main St, Anytown, USA',
      phone: '+1-555-0123',
      email: 'john.doe@example.com'
    },
    history: [
      { id:1, date: '2024-01-10T00:00:00Z', event: 'Initial Visit', description: 'First consultation for general health check.' },
      { id:2, date: '2024-06-20T00:00:00Z', event: 'Blood Test', description: 'Routine bloodwork showed normal levels.' }
    ],
    ordonnances: [
      { id: 1, date: '2025-10-25T00:00:00Z', medication: 'Aspirin', dosage: '81mg daily', notes: 'For mild fatigue.' }
    ],
    certificates: [
      { id: 1, date: '2025-10-25T00:00:00Z', type: 'Fitness Certificate', duration: 'Valid until 2026-10-25', notes: 'Cleared for work.' }
    ]
  },

{
    id: 2,
    name: 'Jane Smith',
    demographics: {
      dob: '1990-03-22T00:00:00Z',
      gender: 'Female',
      address: '456 Oak Ave, Anytown, USA',
      phone: '+1-555-0456',
      email: 'jane.smith@example.com'
    },
    history: [
      { id:1, date: '2025-03-15T00:00:00Z', event: 'Surgery', description: 'Appendectomy performed successfully.' },
      { id:2, date: '2025-09-10T00:00:00Z', event: 'Follow-up Scan', description: 'No complications observed.' }
    ],
    ordonnances: [
      { id: 2, date: '2025-10-26T00:00:00Z', medication: 'Antibiotic', dosage: '500mg twice daily', notes: 'Post-surgery infection prevention.' }
    ],
    certificates: [
      { id: 2, date: '2025-10-26T00:00:00Z', type: 'Sick Leave', duration: '7 days', notes: 'Recovery from surgery.' }
    ]
  },
  {
    id: 3,
    name: 'Bob Johnson',
    demographics: {
      dob: '1975-11-08T00:00:00Z',
      gender: 'Male',
      address: '789 Pine Rd, Anytown, USA',
      phone: '+1-555-0789',
      email: 'bob.johnson@example.com'
    },
    history: [
      { id:1, date: '2025-01-05T00:00:00Z', event: 'Vaccination Update', description: 'Received annual flu shot.' },
      { id:2, date: '2025-07-12T00:00:00Z', event: 'Allergy Test', description: 'No new allergies identified.' }
    ],
    ordonnances: [
      { id: 3, date: '2025-10-27T00:00:00Z', medication: 'Vitamin D', dosage: '1000IU daily', notes: 'To support immune health.' }
    ],
    certificates: [
      { id: 3, date: '2025-10-27T00:00:00Z', type: 'Travel Certificate', duration: 'Valid for 1 year', notes: 'Vaccination confirmed for travel.' }
    ]
  },
  {
    id: 4,
    name: 'Alice Johnson',
    demographics: {
      dob: '1985-07-14T00:00:00Z',
      gender: 'Female',
      address: '101 Elm St, Anytown, USA',
      phone: '+1-555-1011',
      email: 'alice.johnson@example.com'
    },
    history: [
      { id:1, date: '2025-02-20T00:00:00Z', event: 'Medication Review', description: 'Adjusted blood pressure meds.' },
      { id:2, date: '2025-08-30T00:00:00Z', event: 'Eye Exam', description: 'Prescribed new glasses.' }
    ],
    ordonnances: [
      { id: 4, date: '2025-10-25T00:00:00Z', medication: 'Lisinopril', dosage: '10mg daily', notes: 'For hypertension management.' }
    ],
    certificates: [
      { id: 4, date: '2025-10-25T00:00:00Z', type: 'Medical Clearance', duration: 'Ongoing', notes: 'Cleared for routine activities.' }
    ]
  },
  {
    id: 5,
    name: 'Charlie Brown',
    demographics: {
      dob: '1992-12-03T00:00:00Z',
      gender: 'Male',
      address: '202 Maple Ln, Anytown, USA',
      phone: '+1-555-1213',
      email: 'charlie.brown@example.com'
    },
    history: [
      { id:1, date: '2025-04-18T00:00:00Z', event: 'Knee Injury', description: 'Sprain from sports activity.' },
      { id:2, date: '2025-10-01T00:00:00Z', event: 'Rehab Session', description: 'Improved mobility noted.' }
    ],
    ordonnances: [
      { id: 5, date: '2025-10-26T00:00:00Z', medication: 'Ibuprofen', dosage: '400mg as needed', notes: 'For pain relief during therapy.' }
    ],
    certificates: [
      { id: 5, date: '2025-10-26T00:00:00Z', type: 'Physical Therapy Clearance', duration: '12 weeks', notes: 'Approved for continued sessions.' }
    ]
  }
  // Add more as needed

,
  {
    id: 6,
    name: 'Mario Brown',
    demographics: {
      dob: '1992-12-03T00:00:00Z',
      gender: 'Male',
      address: '202 Maple Ln, Anytown, USA',
      phone: '+1-555-1213',
      email: 'charlie.brown@example.com'
    },
    history: [
      { id:1, date: '2025-04-18T00:00:00Z', event: 'Knee Injury', description: 'Sprain from sports activity.' },
      { id:2, date: '2025-10-01T00:00:00Z', event: 'Rehab Session', description: 'Improved mobility noted.' }
    ],
    ordonnances: [
      { id: 5, date: '2025-10-26T00:00:00Z', medication: 'Ibuprofen', dosage: '400mg as needed', notes: 'For pain relief during therapy.' }
    ],
    certificates: [
      { id: 5, date: '2025-10-26T00:00:00Z', type: 'Physical Therapy Clearance', duration: '12 weeks', notes: 'Approved for continued sessions.' }
    ]
  }
,
  {
    id: 7,
    name: 'Luigi Brown',
    demographics: {
      dob: '1992-12-03T00:00:00Z',
      gender: 'Male',
      address: '202 Maple Ln, Anytown, USA',
      phone: '+1-555-1213',
      email: 'charlie.brown@example.com'
    },
    history: [
      { id:1, date: '2025-04-18T00:00:00Z', event: 'Knee Injury', description: 'Sprain from sports activity.' },
      { id:2, date: '2025-10-01T00:00:00Z', event: 'Rehab Session', description: 'Improved mobility noted.' }
    ],
    ordonnances: [
      { id: 5, date: '2025-10-26T00:00:00Z', medication: 'Ibuprofen', dosage: '400mg as needed', notes: 'For pain relief during therapy.' }
    ],
    certificates: [
      { id: 5, date: '2025-10-26T00:00:00Z', type: 'Physical Therapy Clearance', duration: '12 weeks', notes: 'Approved for continued sessions.' }
    ]
  }
,
  {
    id: 6,
    name: 'Abdekka Brown',
    demographics: {
      dob: '1992-12-03T00:00:00Z',
      gender: 'Male',
      address: '202 Maple Ln, Anytown, USA',
      phone: '+1-555-1213',
      email: 'charlie.brown@example.com'
    },
    history: [
      { id:1, date: '2025-04-18T00:00:00Z', event: 'Knee Injury', description: 'Sprain from sports activity.' },
      { id:2, date: '2025-10-01T00:00:00Z', event: 'Rehab Session', description: 'Improved mobility noted.' }
    ],
    ordonnances: [
      { id: 5, date: '2025-10-26T00:00:00Z', medication: 'Ibuprofen', dosage: '400mg as needed', notes: 'For pain relief during therapy.' }
    ],
    certificates: [
      { id: 5, date: '2025-10-26T00:00:00Z', type: 'Physical Therapy Clearance', duration: '12 weeks', notes: 'Approved for continued sessions.' }
    ]
  }
]

