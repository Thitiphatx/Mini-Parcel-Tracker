import { Dialog } from '@base-ui/react/dialog'
import { LoaderCircleIcon, PlusIcon, XIcon } from 'lucide-react'
import type React from 'react'
import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { apiClient } from '@/lib/axios'
import type { ParcelCreateRequest, ParcelDetail } from '@/types/parcel'
import type { ApiResponse } from '@/types/response'

const CreateParcelModal: React.FC = () => {
    const navigate = useNavigate()
    const [isOpen, setIsOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isValidationError, setIsValidationError] = useState(false)

    const handleOpenChange = useCallback((open: boolean) => {
        if (isSubmitting) return
        setIsValidationError(false)
        setIsOpen(open)
    }, [isSubmitting])

    const handleSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (isSubmitting) return
        const form = new FormData(event.currentTarget)
        const payload: ParcelCreateRequest = {
            sender_name: String(form.get('sender_name') || '').trim(),
            receiver_name: String(form.get('receiver_name') || '').trim(),
            destination: String(form.get('destination') || '').trim(),
        }
        if (!payload.sender_name || !payload.receiver_name || !payload.destination) {
            setIsValidationError(true)
            return
        }

        setIsValidationError(false)
        setIsSubmitting(true)
        try {
            const { data } = await apiClient.post<ApiResponse<ParcelDetail>>('/parcels', payload)
            if (!data.success) return
            toast.add({ type: 'success', title: 'Parcel created', description: `Your parcel tracking number is ${data.data.tracking_number}` })
            setIsOpen(false)
            navigate(`/parcel/${data.data.id}`)
        } catch {
            return
        } finally {
            setIsSubmitting(false)
        }
    }, [isSubmitting, navigate])

    return (
        <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
            <Dialog.Trigger render={<Button />}>
                <PlusIcon data-icon="inline-start" /> Create new parcel
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/45" />
                <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-background p-6 text-foreground shadow-xl outline-none">
                    <div className="mb-5 flex items-start justify-between gap-3">
                        <div>
                            <Dialog.Title className="text-lg font-semibold">Create new parcel</Dialog.Title>
                            <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                                Enter the sender, receiver, and destination.
                            </Dialog.Description>
                        </div>
                        <Dialog.Close render={<Button variant="ghost" size="icon" aria-label="Close" disabled={isSubmitting} />}>
                            <XIcon />
                        </Dialog.Close>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <FieldGroup className="gap-4">
                            <Field>
                                <FieldLabel htmlFor="create-sender">Sender name</FieldLabel>
                                <Input id="create-sender" name="sender_name" placeholder="Enter sender name" required maxLength={100} disabled={isSubmitting} />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="create-receiver">Receiver name</FieldLabel>
                                <Input id="create-receiver" name="receiver_name" placeholder="Enter receiver name" required maxLength={100} disabled={isSubmitting} />
                            </Field>
                            <Field>
                                <FieldLabel htmlFor="create-destination">Destination</FieldLabel>
                                <Input id="create-destination" name="destination" placeholder="Enter destination" required maxLength={255} disabled={isSubmitting} />
                            </Field>
                            {isValidationError && <p role="alert" className="text-sm text-destructive">All fields are required.</p>}
                            <div className="flex justify-end gap-2 pt-2">
                                <Dialog.Close render={<Button type="button" variant="outline" disabled={isSubmitting} />}>
                                    Cancel
                                </Dialog.Close>
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting && <LoaderCircleIcon className="animate-spin" aria-hidden="true" />}
                                    {isSubmitting ? 'Creating…' : 'Create parcel'}
                                </Button>
                            </div>
                        </FieldGroup>
                    </form>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    )
}

export default CreateParcelModal
