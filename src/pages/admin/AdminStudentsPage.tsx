import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Search, ShieldAlert, UserCheck, Users, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card } from '@/components/common/Card'
import { Textarea } from '@/components/common/Input'
import { Avatar, EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { AdminShell } from '@/components/layout/AdminShell'
import { useAuth } from '@/hooks/useAuth'
import { adminService } from '@/services/adminService'
import type { StudentProfile } from '@/types'
import { calculateProfileCompletion } from '@/utils/profileCompletion'
import { ROLE_LABELS } from '@/utils/rbac'
import { suspensionSchema, type SuspensionFormValues } from '@/utils/validation'

export function AdminStudentsPage() {
  const { profile, countries, universities } = useAuth()
  const [students, setStudents] = useState<StudentProfile[]>([])
  const [search, setSearch] = useState('')
  const [homeFilter, setHomeFilter] = useState('all')
  const [destFilter, setDestFilter] = useState('all')
  const [uniFilter, setUniFilter] = useState('all')
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null)
  const [suspendTarget, setSuspendTarget] = useState<StudentProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const suspensionForm = useForm<SuspensionFormValues>({
    resolver: zodResolver(suspensionSchema),
    defaultValues: { reason: '' },
  })

  useEffect(() => {
    let active = true
    async function load() {
      if (!profile) return
      try {
        const list = await adminService.getStudentsDirectory(profile)
        if (active) setStudents(list)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load students directory.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [profile])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return students.filter((s) => {
      const matchesHome = homeFilter === 'all' || s.homeCountryId === homeFilter
      const matchesDest = destFilter === 'all' || s.destinationCountryId === destFilter
      const matchesUni = uniFilter === 'all' || s.universityId === uniFilter
      const matchesQuery =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.course.toLowerCase().includes(q)
      return matchesHome && matchesDest && matchesUni && matchesQuery
    })
  }, [students, search, homeFilter, destFilter, uniFilter])

  const getCountryName = (id: string | null) =>
    countries.find((c) => c.id === id)?.name ?? 'Unspecified'
  const getUniName = (id: string | null, custom?: string) =>
    universities.find((u) => u.id === id)?.name || custom || 'Unspecified'

  const handleSuspendSubmit = async (values: SuspensionFormValues) => {
    if (!profile || !suspendTarget) return
    setError(null)
    setFeedback(null)
    try {
      await adminService.setAccountStatus({
        actor: profile,
        targetUserId: suspendTarget.id,
        status: 'suspended',
        reason: values.reason,
      })
      const updated = await adminService.getStudentsDirectory(profile)
      setStudents(updated)
      setSuspendTarget(null)
      suspensionForm.reset()
      setFeedback(`Suspended ${suspendTarget.fullName} and recorded audit entry.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to suspend student.')
    }
  }

  const handleReactivate = async (target: StudentProfile) => {
    if (!profile) return
    setError(null)
    setFeedback(null)
    try {
      await adminService.setAccountStatus({
        actor: profile,
        targetUserId: target.id,
        status: 'active',
        reason: 'Account reactivated by administrator',
      })
      const updated = await adminService.getStudentsDirectory(profile)
      setStudents(updated)
      setSelectedStudent((prev) =>
        prev?.id === target.id ? updated.find((u) => u.id === target.id) ?? null : prev,
      )
      setFeedback(`Reactivated ${target.fullName}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reactivate student.')
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
            Student Management
          </h1>
          <p className="mt-1 text-sm text-[#202B38]/70">
            Inspect student profiles, completion status, and manage account suspensions safely.
          </p>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
        {feedback && <Alert variant="success">{feedback}</Alert>}

        <div className="grid gap-3 rounded-2xl border border-[#202B38]/10 bg-white p-4 md:grid-cols-4">
          <div className="relative">
            <label htmlFor="admin-student-search" className="sr-only">
              Search students
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
              aria-hidden="true"
            />
            <input
              id="admin-student-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or course..."
              className="h-11 w-full rounded-xl border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38]"
            />
          </div>
          <Select
            aria-label="Filter by home country"
            value={homeFilter}
            onChange={(e) => setHomeFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Home Countries' },
              ...countries.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
          <Select
            aria-label="Filter by destination country"
            value={destFilter}
            onChange={(e) => setDestFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Destinations' },
              ...countries.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
          <Select
            aria-label="Filter by university"
            value={uniFilter}
            onChange={(e) => setUniFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Universities' },
              ...universities.map((u) => ({ value: u.id, label: u.name })),
            ]}
          />
        </div>

        {isLoading ? (
          <LoadingState label="Loading student directory..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No matching student records"
            description="Adjust your search or country/university filters."
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#202B38]/10 bg-[#F7F5F0]/70 text-xs uppercase tracking-wider text-[#202B38]/65">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Journey</th>
                    <th className="px-4 py-3">University</th>
                    <th className="px-4 py-3">Role / Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#202B38]/8">
                  {filtered.map((student) => {
                    const status = student.accountStatus ?? 'active'
                    const completion = calculateProfileCompletion(student).percentage
                    return (
                      <tr key={student.id} className="hover:bg-[#F7F5F0]/40">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <Avatar src={student.avatarUrl} name={student.fullName} size="sm" />
                            <div>
                              <p className="font-semibold text-[#202B38]">{student.fullName}</p>
                              <p className="text-xs text-[#202B38]/65">
                                {student.course || 'No course'} · {completion}% complete
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          {getCountryName(student.homeCountryId)} →{' '}
                          {getCountryName(student.destinationCountryId)}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          {getUniName(student.universityId, student.customUniversityName)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            <Badge variant="ivory">{ROLE_LABELS[student.role]}</Badge>
                            <Badge variant={status === 'suspended' ? 'navy' : 'sage'}>
                              {status}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedStudent(student)}
                            >
                              Inspect
                            </Button>
                            {student.id !== profile?.id &&
                              (status === 'suspended' ? (
                                <Button
                                  variant="sage"
                                  size="sm"
                                  onClick={() => handleReactivate(student)}
                                >
                                  Reactivate
                                </Button>
                              ) : (
                                <Button
                                  variant="danger"
                                  size="sm"
                                  onClick={() => setSuspendTarget(student)}
                                >
                                  Suspend
                                </Button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {/* Inspect Student Modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B38]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-lg p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#202B38]">
                  {selectedStudent.fullName}
                </h2>
                <p className="text-xs text-[#202B38]/70">
                  Joined{' '}
                  {new Date(selectedStudent.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close student details"
                className="rounded-full p-1.5 hover:bg-[#F7F5F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm text-[#202B38]/85">
              <p>
                <strong>Journey:</strong> {getCountryName(selectedStudent.homeCountryId)} →{' '}
                {getCountryName(selectedStudent.destinationCountryId)}
              </p>
              <p>
                <strong>University:</strong>{' '}
                {getUniName(selectedStudent.universityId, selectedStudent.customUniversityName)}
              </p>
              <p>
                <strong>Profile Completion:</strong>{' '}
                {calculateProfileCompletion(selectedStudent).percentage}%
              </p>
              <p>
                <strong>Account Status:</strong> {selectedStudent.accountStatus ?? 'active'}
              </p>
              {selectedStudent.suspensionReason && (
                <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-900">
                  <strong>Suspension Reason:</strong> {selectedStudent.suspensionReason}
                </p>
              )}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              {selectedStudent.accountStatus === 'suspended' && (
                <Button variant="sage" size="sm" onClick={() => handleReactivate(selectedStudent)}>
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  Reactivate Account
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setSelectedStudent(null)}>
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Suspend Account Modal */}
      {suspendTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#202B38]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-rose-700" aria-hidden="true" />
              <h2 className="font-serif text-xl font-semibold text-[#202B38]">
                Suspend {suspendTarget.fullName}
              </h2>
            </div>
            <p className="mt-2 text-xs text-[#202B38]/75">
              Suspending preserves all user records while blocking protected access. An audit log
              entry is created automatically.
            </p>
            <form
              onSubmit={suspensionForm.handleSubmit(handleSuspendSubmit)}
              className="mt-4 space-y-4"
              noValidate
            >
              <Textarea
                label="Administrative suspension reason"
                placeholder="State the verified policy reason..."
                error={suspensionForm.formState.errors.reason?.message}
                {...suspensionForm.register('reason')}
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setSuspendTarget(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  size="sm"
                  isLoading={suspensionForm.formState.isSubmitting}
                >
                  Confirm Suspension
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </AdminShell>
  )
}
