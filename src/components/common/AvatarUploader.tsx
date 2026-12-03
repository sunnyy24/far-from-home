import { useRef, useState, type ChangeEvent } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { Avatar } from '@/components/common/LoadingState'
import { Button } from '@/components/common/Button'
import { profileService } from '@/services/profileService'

interface AvatarUploaderProps {
  userId: string
  name: string
  value: string | null
  onChange: (url: string | null) => void
}

export function AvatarUploader({ userId, name, value, onChange }: AvatarUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setError(null)
    setIsUploading(true)
    try {
      const uploadedUrl = await profileService.uploadAvatar(userId, file)
      onChange(uploadedUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload photo.')
    } finally {
      setIsUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Avatar src={value} name={name} size="lg" />
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload profile picture"
          />
          <Button
            variant="outline"
            size="sm"
            isLoading={isUploading}
            onClick={() => inputRef.current?.click()}
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {value ? 'Change photo' : 'Upload photo'}
          </Button>
          {value && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChange(null)}
              aria-label="Remove profile photo"
            >
              <Trash2 className="h-4 w-4 text-rose-600" aria-hidden="true" />
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-[#202B38]/60">Optional · JPG, PNG or WebP up to 2 MB.</p>
        {error && (
          <p className="text-xs font-medium text-rose-600" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

