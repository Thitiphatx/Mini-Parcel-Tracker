import type { Parcel, ParcelStatus } from "@/types/parcel"

export interface IParcelTableDataProps {
    parcels: Parcel[]
    isLoading: boolean
    isError: boolean
    onRetry: () => void
}

export interface ParcelFilter {
    id?: number
    tracking_number?: string
    sender_name?: string
    receiver_name?: string
    status?: ParcelStatus[]
    destination?: string
    from_created_at?: Date
    to_created_at?: Date
    page?: number
    size?: number
}

export type ParcelSortField = 'tracking_number' | 'sender_name' | 'receiver_name' | 'destination' | 'status' | 'created_at'
export type SortOrder = 'asc' | 'desc'

export interface ParcelQuery extends ParcelFilter {
    page: number
    size: number
    sort_by: ParcelSortField
    sort_order: SortOrder
}

export type ParcelQueryOptions = Omit<ParcelQuery, 'page' | 'size'>

export interface IParcelTableFilterProps {
    onApply: (options: ParcelQueryOptions) => void
    isLoading: boolean
}
