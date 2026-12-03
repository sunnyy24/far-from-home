import { createContext } from 'react'
import type { AuthUser, Country, StudentProfile, University } from '@/types'

export interface AuthContextValue {
  user: AuthUser | null
  profile: StudentProfile | null
  countries: Country[]
  universities: University[]
  isLoading: boolean
  isAuthenticated: boolean
  refreshProfile: () => Promise<StudentProfile | null>
  setProfileState: (profile: StudentProfile | null) => void
  login: (email: string, password: string) => Promise<StudentProfile | null>
  register: (params: {
    fullName: string
    email: string
    password: string
  }) => Promise<{ requiresEmailVerification?: boolean }>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

