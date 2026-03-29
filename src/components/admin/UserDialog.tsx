"use client"

import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/PhoneInput";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { Loader2 } from "lucide-react";

const userSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    role: z.enum(["ADMIN", "SUPER_ADMIN", "ORGANIZATION"]),
    phone: z.string().optional(),
    address: z.string().optional(),
    slug: z.string().optional().transform(v => v?.toLowerCase().trim().replace(/[\s\W-]+/g, '-').replace(/^-+|-+$/g, '') || undefined),
}).superRefine((data, ctx) => {
    if (data.role === "ORGANIZATION") {
        if (!data.phone || data.phone.length < 10) {
            ctx.addIssue({ path: ["phone"], message: "Phone number is required for organizations (min 10 chars).", code: z.ZodIssueCode.custom });
        }
        if (!data.address || data.address.length < 5) {
            ctx.addIssue({ path: ["address"], message: "Address is required for organizations.", code: z.ZodIssueCode.custom });
        }
    }
});

type UserFormValues = z.infer<typeof userSchema>;

export interface UserDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
}

export default function UserDialog({ open, onOpenChange, onSuccess }: UserDialogProps) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const { register, handleSubmit, reset, watch, setValue, control, formState: { errors } } = useForm<UserFormValues>({
        resolver: zodResolver(userSchema) as any,
        defaultValues: {
            role: "ORGANIZATION"
        }
    });

    const selectedRole = watch("role");
    const nameValue = watch("name");

    // Auto-fill slug from org name
    useEffect(() => {
        if (selectedRole === 'ORGANIZATION' && nameValue) {
            const auto = nameValue.toLowerCase().trim().replace(/[\s\W-]+/g, '-').replace(/^-+|-+$/g, '');
            setValue("slug", auto);
        }
    }, [nameValue, selectedRole, setValue]);

    useEffect(() => {
        if (open) {
            reset({ role: "ORGANIZATION", name: "", email: "", password: "", phone: "", address: "" });
            setError("");
        }
    }, [open, reset]);

    const onSubmit = async (data: UserFormValues) => {
        setLoading(true);
        setError("");
        try {
            const res = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (res.ok) {
                onSuccess();
                onOpenChange(false);
            } else {
                const err = await res.json();
                setError(err.message || 'Failed to create user');
            }
        } catch (error) {
            console.error(error);
            setError('An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent onOpenChange={onOpenChange} className="sm:max-w-[425px] flex flex-col p-0 overflow-hidden bg-neutral-900 border-neutral-800 text-white max-h-[90vh]">
                <DialogHeader className="p-6 pb-0 shrink-0">
                    <DialogTitle>Create New User</DialogTitle>
                    <DialogDescription className="text-gray-400">
                        Add a new administrator or organization to the system.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-6 space-y-4">
                        {error && (
                            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-sm rounded-lg">
                                {error}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Role</Label>
                            <Select 
                                value={selectedRole}
                                onValueChange={(val) => setValue("role", val as any)} 
                                options={[
                                    { value: "ADMIN", label: "Administrator" },
                                    { value: "SUPER_ADMIN", label: "Super Administrator" },
                                    { value: "ORGANIZATION", label: "Organization" }
                                ]}
                                placeholder="Select a role"
                            />
                            {errors.role && <p className="text-red-500 text-xs">{errors.role.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="name">Full Name / Org Name</Label>
                            <Input
                                id="name"
                                className="bg-neutral-950 border-neutral-800"
                                {...register("name")}
                            />
                            {errors.name && <p className="text-red-500 text-xs">{errors.name.message}</p>}
                        </div>

                        {selectedRole === "ORGANIZATION" && (
                            <div className="space-y-2">
                                <Label htmlFor="slug">Org Slug <span className="text-gray-500 font-normal">(URL identifier)</span></Label>
                                <div className="flex items-center gap-1">
                                    <span className="text-xs text-gray-500 shrink-0">/org/</span>
                                    <Input
                                        id="slug"
                                        placeholder="my-organization"
                                        className="bg-neutral-950 border-neutral-800 font-mono text-sm"
                                        {...register("slug")}
                                    />
                                </div>
                                {errors.slug && <p className="text-red-500 text-xs">{errors.slug.message}</p>}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="email">Email Address</Label>
                            <Input
                                id="email"
                                type="email"
                                className="bg-neutral-950 border-neutral-800"
                                {...register("email")}
                            />
                            {errors.email && <p className="text-red-500 text-xs">{errors.email.message}</p>}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="password">Temporary Password</Label>
                            <Input
                                id="password"
                                type="password"
                                className="bg-neutral-950 border-neutral-800"
                                {...register("password")}
                            />
                            {errors.password && <p className="text-red-500 text-xs">{errors.password.message}</p>}
                        </div>

                        {selectedRole === "ORGANIZATION" && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="phone">Phone Number</Label>
                                    <Controller
                                        name="phone"
                                        control={control}
                                        render={({ field }) => (
                                            <PhoneInput
                                                {...field}
                                                id="phone"
                                                className="bg-neutral-950 border-neutral-800"
                                            />
                                        )}
                                    />
                                    {errors.phone && <p className="text-red-500 text-xs">{errors.phone.message}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="address">Address</Label>
                                    <Input
                                        id="address"
                                        className="bg-neutral-950 border-neutral-800"
                                        {...register("address")}
                                    />
                                    {errors.address && <p className="text-red-500 text-xs">{errors.address.message}</p>}
                                </div>
                            </>
                        )}
                    </div>

                    <div className="p-6 pt-4 border-t border-neutral-800 shrink-0 flex justify-end gap-2 bg-neutral-900/50">
                        <Button type="button" variant="ghost" className="hover:bg-neutral-800 hover:text-white" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="bg-emerald-700 hover:bg-emerald-600 text-white">
                            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Create User
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
