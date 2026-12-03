import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AuthContext, type AuthContextValue } from '@/contexts/authContextStore'
import { authService } from '@/services/authService'
import { catalogService } from '@/services/catalogService'
import { profileService } from '@/services/profileService'
import type { AuthUser, Country, StudentProfile, University } from '@/types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [profile, setProfile] = useState<StudentProfile | null>(null)
  const [countries, setCountries] = useState<Country[]>([])
  const [universities, setUniversities] = useState<University[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        const [countryList, universityList, currentUser] = await Promise.all([
          catalogService.getCountries(),
          catalogService.getUniversities(),
          authService.getCurrentUser(),
        ])

        if (!active) return
        setCountries(countryList)
        setUniversities(universityList)
        setUser(currentUser)

        if (currentUser) {
          const fetchedProfile = await profileService.getProfile(currentUser.id)
          if (active) setProfile(fetchedProfile)
        } else {
          setProfile(null)
        }
      } catch {
        if (active) {
          setUser(null)
          setProfile(null)
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void initialize()

    const unsubscribe = authService.onAuthStateChange((nextUser) => {
      setUser(nextUser)
      if (!nextUser) {
        setProfile(null)
      } else {
        void profileService.getProfile(nextUser.id).then(setProfile).catch(() => setProfile(null))
      }
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!user) return null
    const updated = await profileService.getProfile(user.id)
    setProfile(updated)
    return updated
  }, [user])

  const login = useCallback(async (email: string, password: string) => {
    const loggedInUser = await authService.login({ email, password })
    setUser(loggedInUser)
    const fetchedProfile = await profileService.getProfile(loggedInUser.id)
    setProfile(fetchedProfile)
    return fetchedProfile
  }, [])

  const register = useCallback(
    async (params: { fullName: string; email: string; password: string }) => {
      const result = await authService.register(params)
      if (!result.requiresEmailVerification) {
        setUser(result.user)
        const fetchedProfile = await profileService.getProfile(result.user.id)
        setProfile(fetchedProfile)
      }
      return { requiresEmailVerification: result.requiresEmailVerification }
    },
    [],
  )

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
    setProfile(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      countries,
      universities,
      isLoading,
      isAuthenticated: Boolean(user),
      refreshProfile,
      setProfileState: setProfile,
      login,
      register,
      logout,
    }),
    [
      user,
      profile,
      countries,
      universities,
      isLoading,
      refreshProfile,
      login,
      register,
      logout,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
