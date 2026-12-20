export type ParcelStatus = "PENDING" | "PACKED" | "SHIPPED" | "DELIVERED" | "CANCELLED"
export interface ParcelItem {
    id: number
    tracking_number: string
    sender_name: string
    receiver_name: string
    destination: string
    status: ParcelStatus
    created_at: string
}

export type Parcel = ParcelItem

export interface ParcelDetail extends Parcel {
    updated_at: string
}

export interface ParcelCreateRequest {
    sender_name: string
    receiver_name: string
    destination: string
}
