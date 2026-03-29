import * as React from "react"
import { Input, type InputProps } from "./input"
import { formatPhoneNumber, stripPhoneFormatting } from "@/lib/utils"

export interface PhoneInputProps extends Omit<InputProps, 'onChange' | 'value'> {
    value?: string | null;
    onChange?: (value: string) => void;
}

const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
    ({ value = "", onChange, ...props }, ref) => {
        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const raw = e.target.value;
            const digits = stripPhoneFormatting(raw);
            if (onChange) {
                onChange(digits);
            }
        };

        const displayValue = formatPhoneNumber(value || "");

        return (
            <Input
                {...props}
                ref={ref}
                type="tel"
                value={displayValue}
                onChange={handleChange}
                placeholder="+1 (888) 888 88-88"
            />
        )
    }
)
PhoneInput.displayName = "PhoneInput"

export { PhoneInput }
