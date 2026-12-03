import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Flag, Heart, Lock, MessageSquare, Users } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Alert } from '@/components/common/Alert'
import { Badge } from '@/components/common/Badge'
import { Button } from '@/components/common/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/common/Card'
import { Input, Textarea } from '@/components/common/Input'
import { Avatar, EmptyState } from '@/components/common/LoadingState'
import type {
  CommunityComment,
  CommunityGroup,
  CommunityMember,
  CommunityPost,
  ReportTargetType,
} from '@/types'
import {
  communityCommentSchema,
  communityPostSchema,
  type CommunityCommentFormValues,
  type CommunityPostFormValues,
} from '@/utils/validation'

interface CommunityFeedPanelProps {
  community: CommunityGroup
  currentUserId: string
  members: CommunityMember[]
  posts: CommunityPost[]
  comments: CommunityComment[]
  isMember: boolean
  isBusyMembership?: boolean
  onBack: () => void
  onJoin: () => void
  onLeave: () => void
  onCreatePost: (values: CommunityPostFormValues) => Promise<void>
  onToggleLike: (postId: string) => void
  onAddComment: (postId: string, values: CommunityCommentFormValues) => Promise<void>
  onReport: (type: ReportTargetType, id: string, label: string) => void
}

function CommentForm({
  onSubmit,
}: {
  onSubmit: (values: CommunityCommentFormValues) => Promise<void>
}) {
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CommunityCommentFormValues>({
    resolver: zodResolver(communityCommentSchema),
    defaultValues: { content: '' },
  })

  const handle = async (values: CommunityCommentFormValues) => {
    setError(null)
    try {
      await onSubmit(values)
      reset()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post comment.')
    }
  }

  return (
    <form onSubmit={handleSubmit(handle)} className="mt-3 space-y-2" noValidate>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <Input
            placeholder="Write a helpful reply..."
            aria-label="Write a reply"
            error={errors.content?.message}
            {...register('content')}
          />
        </div>
        <Button type="submit" size="sm" isLoading={isSubmitting} className="sm:self-start sm:mt-0.5">
          Reply
        </Button>
      </div>
    </form>
  )
}

export function CommunityFeedPanel({
  community,
  currentUserId,
  members,
  posts,
  comments,
  isMember,
  isBusyMembership,
  onBack,
  onJoin,
  onLeave,
  onCreatePost,
  onToggleLike,
  onAddComment,
  onReport,
}: CommunityFeedPanelProps) {
  const [postError, setPostError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CommunityPostFormValues>({
    resolver: zodResolver(communityPostSchema),
    defaultValues: { title: '', content: '' },
  })

  const handlePostSubmit = async (values: CommunityPostFormValues) => {
    setPostError(null)
    try {
      await onCreatePost(values)
      reset()
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Unable to publish post.')
    }
  }

  const canParticipate = !community.isPrivate || isMember

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Communities
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="sand">{community.category}</Badge>
              {community.isPrivate && (
                <Badge variant="navy">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Private Community
                </Badge>
              )}
              {community.isDemoContent && <Badge variant="ivory">Demo Community</Badge>}
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[#202B38]">{community.name}</h2>
            <p className="max-w-2xl text-sm text-[#202B38]/75">{community.description}</p>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#202B38]/65">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {members.length} member{members.length === 1 ? '' : 's'}
            </p>
          </div>

          <div className="shrink-0">
            {isMember ? (
              <Button variant="outline" isLoading={isBusyMembership} onClick={onLeave}>
                Leave Community
              </Button>
            ) : (
              <Button variant="primary" isLoading={isBusyMembership} onClick={onJoin}>
                Join Community
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Create Post */}
          {canParticipate ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Start a Discussion</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit(handlePostSubmit)} className="space-y-3" noValidate>
                  {postError && <Alert variant="error">{postError}</Alert>}
                  <Input
                    label="Post title"
                    placeholder="Ask a question or share a campus tip..."
                    error={errors.title?.message}
                    {...register('title')}
                  />
                  <Textarea
                    label="Message"
                    placeholder="Write your message for fellow students..."
                    error={errors.content?.message}
                    {...register('content')}
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" isLoading={isSubmitting}>
                      Publish Post
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Alert variant="info" title="Members-only community">
              Join <strong>{community.name}</strong> to view member posts and participate in
              discussions.
            </Alert>
          )}

          {/* Posts Feed */}
          {canParticipate &&
            (posts.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="h-5 w-5" />}
                title="No discussions yet"
                description="Be the first student to start a conversation in this community."
              />
            ) : (
              <div className="space-y-4">
                {posts.map((post) => {
                  const postComments = comments.filter((c) => c.postId === post.id)
                  const likedByMe = post.likeUserIds.includes(currentUserId)
                  return (
                    <Card key={post.id}>
                      <CardContent className="space-y-3 p-6">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <Avatar src={post.authorAvatarUrl} name={post.authorName} size="sm" />
                            <div>
                              <p className="text-sm font-semibold text-[#202B38]">
                                {post.authorName}
                              </p>
                              <p className="text-xs text-[#202B38]/60">
                                {new Date(post.createdAt).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </p>
                            </div>
                          </div>

                          {post.authorId !== currentUserId && (
                            <button
                              type="button"
                              onClick={() => onReport('post', post.id, post.title)}
                              className="inline-flex items-center gap-1 text-xs text-[#202B38]/60 hover:text-rose-700 cursor-pointer"
                              aria-label={`Report post ${post.title}`}
                            >
                              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                              Report
                            </button>
                          )}
                        </div>

                        <div>
                          <h3 className="font-serif text-lg font-semibold text-[#202B38]">
                            {post.title}
                          </h3>
                          <p className="mt-1 text-sm leading-relaxed text-[#202B38]/80">
                            {post.content}
                          </p>
                        </div>

                        <div className="flex items-center gap-4 border-t border-[#202B38]/8 pt-3">
                          <button
                            type="button"
                            onClick={() => onToggleLike(post.id)}
                            aria-pressed={likedByMe}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#202B38]/75 hover:text-[#202B38] cursor-pointer"
                          >
                            <Heart
                              className={`h-4 w-4 ${likedByMe ? 'fill-rose-600 text-rose-600' : ''}`}
                              aria-hidden="true"
                            />
                            {post.likeUserIds.length} Like{post.likeUserIds.length === 1 ? '' : 's'}
                          </button>
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#202B38]/65">
                            <MessageSquare className="h-4 w-4" aria-hidden="true" />
                            {postComments.length} Comment{postComments.length === 1 ? '' : 's'}
                          </span>
                        </div>

                        {/* Comments */}
                        {postComments.length > 0 && (
                          <div className="space-y-2 border-t border-[#202B38]/8 pt-3">
                            {postComments.map((comment) => (
                              <div
                                key={comment.id}
                                className="flex items-start justify-between gap-2 rounded-xl bg-[#F7F5F0]/70 p-3 text-xs"
                              >
                                <div>
                                  <span className="font-semibold text-[#202B38]">
                                    {comment.authorName}:{' '}
                                  </span>
                                  <span className="text-[#202B38]/80">{comment.content}</span>
                                </div>
                                {comment.authorId !== currentUserId && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onReport('comment', comment.id, comment.content.slice(0, 40))
                                    }
                                    className="shrink-0 text-[#202B38]/55 hover:text-rose-700 cursor-pointer"
                                    aria-label="Report comment"
                                  >
                                    <Flag className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        <CommentForm onSubmit={(vals) => onAddComment(post.id, vals)} />
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ))}
        </div>

        {/* Members List */}
        <div className="lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Members ({members.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {members.length === 0 ? (
                <p className="text-xs text-[#202B38]/65">No members yet. Join to be the first!</p>
              ) : (
                members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F5F0]/60 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={member.avatarUrl} name={member.displayName} size="sm" />
                      <span className="truncate text-xs font-medium text-[#202B38]">
                        {member.displayName}
                      </span>
                    </div>
                    {member.role === 'moderator' && <Badge variant="sage">Guide</Badge>}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

