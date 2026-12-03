import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, FileText, Plus, Search, ShieldAlert } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card'
import { Input, Textarea } from '@/components/common/Input'
import { EmptyState, LoadingState } from '@/components/common/LoadingState'
import { Select } from '@/components/common/Select'
import { AdminShell } from '@/components/layout/AdminShell'
import { useAuth } from '@/hooks/useAuth'
import { PHASE2_LANGUAGES } from '@/lib/essentialsSeed'
import { adminService } from '@/services/adminService'
import type { ContentEntityType, ContentStatus, ManagedContentItem } from '@/types'
import { managedContentSchema, type ManagedContentFormValues } from '@/utils/validation'

export function AdminContentPage() {
  const { profile, countries } = useAuth()
  const [items, setItems] = useState<ManagedContentItem[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all')
  const [langFilter, setLangFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState<'all' | ContentEntityType>('all')
  const [editingItem, setEditingItem] = useState<ManagedContentItem | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const form = useForm<ManagedContentFormValues>({
    resolver: zodResolver(managedContentSchema),
    defaultValues: {
      entityType: 'service_guide',
      title: '',
      summary: '',
      countryId: '',
      language: 'English',
      category: 'banking',
      status: 'Draft',
      isVerified: false,
      verificationSource: '',
    },
  })

  useEffect(() => {
    let active = true
    async function load() {
      if (!profile) return
      try {
        const list = await adminService.getManagedContent(profile)
        if (active) setItems(list)
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load content catalog.')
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
    return items.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter
      const matchesLang = langFilter === 'all' || item.language === langFilter
      const matchesType = typeFilter === 'all' || item.entityType === typeFilter
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      return matchesStatus && matchesLang && matchesType && matchesQuery
    })
  }, [items, search, statusFilter, langFilter, typeFilter])

  const openCreate = () => {
    setEditingItem(null)
    form.reset({
      entityType: 'service_guide',
      title: '',
      summary: '',
      countryId: '',
      language: 'English',
      category: 'banking',
      status: 'Draft',
      isVerified: false,
      verificationSource: '',
    })
    setShowForm(true)
  }

  const openEdit = (item: ManagedContentItem) => {
    setEditingItem(item)
    form.reset({
      entityType: item.entityType,
      title: item.title,
      summary: item.summary,
      countryId: item.countryId ?? '',
      language: item.language,
      category: item.category,
      status: item.status,
      isVerified: item.isVerified,
      verificationSource: item.verificationSource,
    })
    setShowForm(true)
  }

  const handleSave = async (values: ManagedContentFormValues) => {
    if (!profile) return
    setError(null)
    setFeedback(null)
    try {
      const saved = await adminService.saveContentItem({
        actor: profile,
        item: {
          id: editingItem?.id,
          entityType: values.entityType,
          title: values.title,
          summary: values.summary,
          countryId: values.countryId || null,
          language: values.language,
          category: values.category,
          status: values.status,
          isVerified: values.isVerified,
          verificationSource: values.verificationSource || '',
        },
      })
      setItems((prev) =>
        editingItem ? prev.map((i) => (i.id === saved.id ? saved : i)) : [saved, ...prev],
      )
      setShowForm(false)
      setFeedback(`Saved "${saved.title}" (${saved.status}).`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save content.')
    }
  }

  const handleStatusChange = async (itemId: string, status: ContentStatus) => {
    if (!profile) return
    setError(null)
    try {
      const target = items.find((i) => i.id === itemId)
      const updated = await adminService.updateContentStatus({
        actor: profile,
        itemId,
        status,
        entityType: target?.entityType,
      })
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
      setFeedback(`Updated status of "${updated.title}" to ${status}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status.')
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#202B38]">
              Content Management
            </h1>
            <p className="mt-1 text-sm text-[#202B38]/70">
              Manage guides, food, cultural notes, language phrases, and FAQs with verification
              provenance.
            </p>
          </div>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Content
          </Button>
        </div>

        <Alert variant="info">
          <span className="inline-flex items-center gap-1.5 text-xs">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            Seeded demo content defaults to unverified. Immigration, healthcare, and emergency
            guidance require an explicit official verification source before being marked Verified.
          </span>
        </Alert>

        {error && <Alert variant="error">{error}</Alert>}
        {feedback && <Alert variant="success">{feedback}</Alert>}

        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle>{editingItem ? 'Edit Content Item' : 'Create Content Item'}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(handleSave)} className="space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Select
                    label="Content Type"
                    disabled={Boolean(editingItem)}
                    options={[
                      { value: 'welcome_guide', label: 'Welcome Hub Guide' },
                      { value: 'service_guide', label: 'Essential Service Guide' },
                      { value: 'food_item', label: 'Food Item' },
                      { value: 'cultural_guide', label: 'Cultural Guide' },
                      { value: 'language_phrase', label: 'Language Phrase' },
                      { value: 'support_faq', label: 'Support FAQ' },
                    ]}
                    {...form.register('entityType')}
                  />
                  <Select
                    label="Country (required for Food & Culture)"
                    placeholder="Global / All"
                    options={countries.map((c) => ({ value: c.id, label: c.name }))}
                    {...form.register('countryId')}
                  />
                  <Select
                    label="Language"
                    options={PHASE2_LANGUAGES.map((l) => ({ value: l, label: l }))}
                    {...form.register('language')}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Title / Question"
                    error={form.formState.errors.title?.message}
                    {...form.register('title')}
                  />
                  <Input
                    label="Category"
                    placeholder="e.g., banking, documentation, healthcare"
                    error={form.formState.errors.category?.message}
                    {...form.register('category')}
                  />
                </div>

                <Textarea
                  label="Summary / Answer"
                  error={form.formState.errors.summary?.message}
                  {...form.register('summary')}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    label="Workflow Status"
                    options={[
                      { value: 'Draft', label: 'Draft' },
                      { value: 'Needs Review', label: 'Needs Review' },
                      { value: 'Published', label: 'Published' },
                      { value: 'Archived', label: 'Archived' },
                    ]}
                    {...form.register('status')}
                  />
                  <Input
                    label="Verification source URL / authority"
                    placeholder="e.g., https://indianfrro.gov.in"
                    error={form.formState.errors.verificationSource?.message}
                    {...form.register('verificationSource')}
                  />
                </div>

                <label className="flex items-center gap-2 text-sm font-medium text-[#202B38] cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#202B38]"
                    {...form.register('isVerified')}
                  />
                  Mark content as verified against official authority
                </label>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={form.formState.isSubmitting}>
                    Save Content
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-3 rounded-2xl border border-[#202B38]/10 bg-white p-4 md:grid-cols-4">
          <div className="relative">
            <label htmlFor="admin-content-search" className="sr-only">
              Search content
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#202B38]/45"
              aria-hidden="true"
            />
            <input
              id="admin-content-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category..."
              className="h-11 w-full rounded-xl border border-[#202B38]/15 bg-white pl-10 pr-4 text-sm text-[#202B38]"
            />
          </div>

          <Select
            aria-label="Filter content type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ContentEntityType)}
            options={[
              { value: 'all', label: 'All Content Types' },
              { value: 'welcome_guide', label: 'Welcome Guides' },
              { value: 'service_guide', label: 'Service Guides' },
              { value: 'food_item', label: 'Food Items' },
              { value: 'cultural_guide', label: 'Cultural Guides' },
              { value: 'language_phrase', label: 'Language Phrases' },
              { value: 'support_faq', label: 'Support FAQs' },
            ]}
          />

          <Select
            aria-label="Filter content status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ContentStatus)}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'Published', label: 'Published' },
              { value: 'Draft', label: 'Draft' },
              { value: 'Needs Review', label: 'Needs Review' },
              { value: 'Archived', label: 'Archived' },
            ]}
          />

          <Select
            aria-label="Filter content language"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Languages' },
              ...PHASE2_LANGUAGES.map((l) => ({ value: l, label: l })),
            ]}
          />
        </div>

        {isLoading ? (
          <LoadingState label="Loading managed content..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No content items found"
            description="Adjust filters or create a new resource."
          />
        ) : (
          <div className="space-y-3">
            {filtered.slice(0, 30).map((item) => (
              <Card key={item.id}>
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="sand">{item.status}</Badge>
                      <Badge variant="ivory">{item.entityType}</Badge>
                      <Badge variant="sage">{item.language}</Badge>
                      {item.isVerified ? (
                        <Badge variant="sage">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Verified
                        </Badge>
                      ) : (
                        <Badge variant="outline">Unverified Demo</Badge>
                      )}
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#202B38]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#202B38]/75 line-clamp-2">{item.summary}</p>
                    {item.verificationSource && (
                      <p className="text-[11px] text-[#202B38]/60">
                        Source: {item.verificationSource}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                      Edit
                    </Button>
                    {item.status !== 'Published' && (
                      <Button
                        size="sm"
                        onClick={() => handleStatusChange(item.id, 'Published')}
                      >
                        Publish
                      </Button>
                    )}
                    {item.status !== 'Archived' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStatusChange(item.id, 'Archived')}
                      >
                        Archive
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  )
}

