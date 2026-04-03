'use client'

import { useRef, KeyboardEvent, ClipboardEvent } from 'react'
import { cn } from '@/lib/utils'

interface OtpBoxInputProps {
    value: string
    onChange: (value: string) => void
    length?: number
    disabled?: boolean
    hasError?: boolean
}

export function OtpBoxInput({ value, onChange, length = 6, disabled, hasError }: OtpBoxInputProps) {
    const inputsRef = useRef<(HTMLInputElement | null)[]>([])

    const digits = Array.from({ length }, (_, i) => value[i] ?? '')

    const focus = (index: number) => {
        inputsRef.current[index]?.focus()
        inputsRef.current[index]?.select()
    }

    const handleChange = (index: number, char: string) => {
        const digit = char.replace(/\D/g, '').slice(-1)
        if (!digit) return
        const next = value.split('')
        next[index] = digit
        // fill any gaps
        const filled = Array.from({ length }, (_, i) => next[i] ?? '')
        onChange(filled.join('').replace(/\s/g, ''))
        if (index < length - 1) focus(index + 1)
    }

    const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace') {
            e.preventDefault()
            const next = value.split('')
            if (next[index]) {
                next[index] = ''
                onChange(next.join(''))
            } else if (index > 0) {
                next[index - 1] = ''
                onChange(next.join(''))
                focus(index - 1)
            }
        } else if (e.key === 'ArrowLeft' && index > 0) {
            focus(index - 1)
        } else if (e.key === 'ArrowRight' && index < length - 1) {
            focus(index + 1)
        }
    }

    const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault()
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
        if (!pasted) return
        const filled = Array.from({ length }, (_, i) => pasted[i] ?? '')
        onChange(filled.join(''))
        const nextFocus = Math.min(pasted.length, length - 1)
        focus(nextFocus)
    }

    return (
        <div className="flex gap-2 justify-center">
            {digits.map((digit, i) => (
                <input
                    key={i}
                    ref={el => { inputsRef.current[i] = el }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                    maxLength={1}
                    value={digit}
                    disabled={disabled}
                    onChange={e => handleChange(i, e.target.value)}
                    onKeyDown={e => handleKeyDown(i, e)}
                    onPaste={handlePaste}
                    onFocus={e => e.target.select()}
                    className={cn(
                        'w-11 h-14 text-center text-xl font-bold rounded-xl border bg-neutral-900 text-white',
                        'transition-all duration-150 outline-none',
                        'focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500',
                        hasError
                            ? 'border-red-500'
                            : digit
                                ? 'border-emerald-500/60'
                                : 'border-neutral-700',
                        disabled && 'opacity-50 cursor-not-allowed'
                    )}
                />
            ))}
        </div>
    )
}
