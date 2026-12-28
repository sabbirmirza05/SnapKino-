'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = {
  open: boolean
  onClose: () => void
  title: string
  variant?: 'modal' | 'drawer'
  className?: string
  children: React.ReactNode
}

/** Accessible modal built on the native <dialog> element (focus trap, Esc, inert page). */
export function NativeDialog({ open, onClose, title, variant = 'modal', className, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className={cn(
        'm-0 max-h-none max-w-none border-0 bg-transparent p-0 text-foreground',
        variant === 'drawer'
          ? 'ml-auto h-dvh w-full sm:w-[420px]'
          : 'mx-auto my-auto h-fit max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-4xl',
      )}
    >
      {open ? (
        <div
          className={cn(
            'relative flex flex-col overflow-hidden border border-border bg-card shadow-2xl',
            variant === 'drawer'
              ? 'h-full animate-in slide-in-from-right duration-300'
              : 'max-h-[92dvh] rounded-2xl animate-in fade-in zoom-in-95 duration-200',
            className,
          )}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-colors hover:bg-accent focus-visible:outline-2"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="sr-only">Close</span>
          </button>
          {children}
        </div>
      ) : null}
    </dialog>
  )
}
