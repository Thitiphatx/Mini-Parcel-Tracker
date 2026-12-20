import { useCallback, useState } from 'react'
import type React from 'react'
import { format } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
    Combobox, ComboboxChip, ComboboxChips, ComboboxChipsInput, ComboboxContent,
    ComboboxEmpty, ComboboxItem, ComboboxList, ComboboxTrigger, useComboboxAnchor,
} from '@/components/ui/combobox'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { ParcelStatus } from '@/types/parcel'
import { formatDateTime } from '@/utils/formatter'
import type { IParcelTableFilterProps, ParcelSortField, SortOrder } from '../interface'

const sortFields: { value: ParcelSortField, label: string }[] = [
    { value: 'created_at', label: 'Created date' },
    { value: 'tracking_number', label: 'Tracking number' },
    { value: 'sender_name', label: 'Sender' },
    { value: 'receiver_name', label: 'Receiver' },
    { value: 'destination', label: 'Destination' },
    { value: 'status', label: 'Status' },
]

const sortOrders: { value: SortOrder, label: string }[] = [
    { value: 'desc', label: 'Descending' },
    { value: 'asc', label: 'Ascending' },
]

const statuses: ParcelStatus[] = ['PENDING', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED']

function getText(form: FormData, name: string): string | undefined {
    return form.get(name)?.toString().trim() || undefined
}

const ParcelTableFilter: React.FC<IParcelTableFilterProps> = ({ onApply, isLoading }) => {
    const anchor = useComboboxAnchor()
    const [selectedStatuses, setSelectedStatuses] = useState<ParcelStatus[]>([])
    const [createdAt, setCreatedAt] = useState<DateRange | undefined>(undefined)
    const [sortBy, setSortBy] = useState<ParcelSortField>('created_at')
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc')

    const handleSubmit = useCallback((event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)

        onApply({
            tracking_number: getText(form, 'tracking_number'),
            sender_name: getText(form, 'sender_name'),
            receiver_name: getText(form, 'receiver_name'),
            destination: getText(form, 'destination'),
            status: selectedStatuses.length ? selectedStatuses : undefined,
            from_created_at: createdAt?.from ? new Date(`${format(createdAt.from, 'yyyy-MM-dd')}T00:00:00.000Z`) : undefined,
            to_created_at: createdAt?.to ? new Date(`${format(createdAt.to, 'yyyy-MM-dd')}T23:59:59.999Z`) : undefined,
            sort_by: sortBy,
            sort_order: sortOrder,
        })
    }, [createdAt, onApply, selectedStatuses, sortBy, sortOrder])

    const handleReset = useCallback(() => {
        setSelectedStatuses([])
        setCreatedAt(undefined)
        setSortBy('created_at')
        setSortOrder('desc')
        onApply({ sort_by: 'created_at', sort_order: 'desc' })
    }, [onApply])

    return (
        <form className="flex flex-col gap-4 p-4" onSubmit={handleSubmit} onReset={handleReset}>
            <FieldGroup className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Field>
                    <FieldLabel htmlFor="tracking-number">Tracking number</FieldLabel>
                    <Input id="tracking-number" name="tracking_number" placeholder='PKG999999'/>
                </Field>
                <Field>
                    <FieldLabel htmlFor="sender-name">Sender</FieldLabel>
                    <Input id="sender-name" name="sender_name" placeholder="Enter sender name" />
                </Field>
                <Field>
                    <FieldLabel htmlFor="receiver-name">Receiver</FieldLabel>
                    <Input id="receiver-name" name="receiver_name" placeholder="Enter receiver name" />
                </Field>
                <Field>
                    <FieldLabel htmlFor="destination">Destination</FieldLabel>
                    <Input id="destination" name="destination" placeholder="Enter destination" />
                </Field>
                <Field>
                    <FieldLabel htmlFor="parcel-status">Status</FieldLabel>
                    <Combobox multiple items={statuses} value={selectedStatuses} onValueChange={setSelectedStatuses}>
                        <ComboboxChips ref={anchor} className="w-full">
                            {selectedStatuses.map((status) => <ComboboxChip key={status}>{status}</ComboboxChip>)}
                            <ComboboxChipsInput id="parcel-status" placeholder={selectedStatuses.length ? '' : 'All statuses'} />
                            <ComboboxTrigger aria-label="Choose statuses" className="ml-auto" />
                        </ComboboxChips>
                        <ComboboxContent anchor={anchor}>
                            <ComboboxEmpty>No statuses found.</ComboboxEmpty>
                            <ComboboxList>
                                {(status: ParcelStatus) => <ComboboxItem key={status} value={status}>{status}</ComboboxItem>}
                            </ComboboxList>
                        </ComboboxContent>
                    </Combobox>
                </Field>
                <Field>
                    <FieldLabel htmlFor="date-picker-range">Created date</FieldLabel>
                    <Popover>
                        <PopoverTrigger render={
                            <Button variant="outline" id="date-picker-range" className="justify-start font-normal">
                                <CalendarIcon data-icon="inline-start" />
                                {createdAt?.from
                                    ? createdAt.to
                                        ? `${formatDateTime(createdAt.from)} - ${formatDateTime(createdAt.to)}`
                                        : formatDateTime(createdAt.from)
                                    : 'Pick a date'}
                            </Button>
                        } />
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="range"
                                defaultMonth={createdAt?.from}
                                selected={createdAt}
                                onSelect={setCreatedAt}
                                numberOfMonths={2}
                            />
                        </PopoverContent>
                    </Popover>
                </Field>
                <Field>
                    <FieldLabel htmlFor="sort-by">Sort by</FieldLabel>
                    <Select items={sortFields} value={sortBy} onValueChange={(value) => { if (value) setSortBy(value) }}>
                        <SelectTrigger id="sort-by" className="w-full"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                {sortFields.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </Field>
                <Field>
                    <FieldLabel htmlFor="sort-order">Order</FieldLabel>
                    <Select items={sortOrders} value={sortOrder} onValueChange={(value) => { if (value) setSortOrder(value) }}>
                        <SelectTrigger id="sort-order" className="w-full"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                {sortOrders.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </Field>
            </FieldGroup>
            <div className="flex gap-2">
                <Button type="submit" disabled={isLoading}>Apply</Button>
                <Button type="reset" variant="outline" disabled={isLoading}>Reset</Button>
            </div>
        </form>
    )
}

export default ParcelTableFilter
