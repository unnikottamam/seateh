import * as React from "react"
import { Input, type InputProps } from "./input"
import { cn, formatPhoneNumber, stripPhoneFormatting } from "@/lib/utils"

export interface PhoneInputProps extends Omit<InputProps, 'onChange' | 'value'> {
    value?: string | null;
    onChange?: (value: string) => void;
}

const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
    ({ value = "", onChange, className, ...props }, ref) => {
        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const raw = e.target.value;
            const digits = stripPhoneFormatting(raw);
            if (onChange) {
                onChange(digits);
            }
        };

        // Strip +1 prefix — it's shown as a static muted label instead
        const displayValue = formatPhoneNumber(value || "").replace(/^\+1\s?/, "");

        return (
            <div className="relative w-full">
                <span className="absolute inset-y-0 left-3 flex items-center text-sm font-medium text-neutral-500 select-none pointer-events-none z-10">
                    +1
                </span>
                <Input
                    {...props}
                    ref={ref}
                    type="tel"
                    value={displayValue}
                    onChange={handleChange}
                    placeholder="(555) 555-5555"
                    className={cn("pl-10", className)}
                />
            </div>
        )
    }
)
PhoneInput.displayName = "PhoneInput"

export { PhoneInput }
