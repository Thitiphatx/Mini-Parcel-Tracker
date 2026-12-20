import type React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime, getParcelStatusBadge } from '@/utils/formatter'
import type { ParcelDetailSectionProps } from '../interface'

const ParcelDetailSection: React.FC<ParcelDetailSectionProps> = ({ parcelInfo, isLoading }) => {
    return (isLoading || parcelInfo ?
        <Card>
            <CardHeader>
                <CardTitle>Parcel information</CardTitle>
                <CardDescription>{isLoading ? <Skeleton className="h-4 w-32" /> : parcelInfo?.tracking_number}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                <Separator />
                {isLoading ? (
                    <div role="status" aria-label="Loading parcel information" className="grid gap-4 sm:grid-cols-2">
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-10 w-3/4" />
                    </div>
                ) : parcelInfo && (
                <dl className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                        <dt className="text-muted-foreground">Status</dt>
                        <dd>{getParcelStatusBadge(parcelInfo.status)}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                        <dt className="text-muted-foreground">Created</dt>
                        <dd>{formatDateTime(new Date(parcelInfo.created_at))}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                        <dt className="text-muted-foreground">Sender</dt>
                        <dd>{parcelInfo.sender_name}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                        <dt className="text-muted-foreground">Receiver</dt>
                        <dd>{parcelInfo.receiver_name}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                        <dt className="text-muted-foreground">Destination</dt>
                        <dd>{parcelInfo.destination}</dd>
                    </div>
                    <div className="flex flex-col gap-1">
                        <dt className="text-muted-foreground">Last update</dt>
                        <dd>{formatDateTime(new Date(parcelInfo.updated_at))}</dd>
                    </div>
                </dl>
                )}
            </CardContent>
        </Card>
        : null
    )
}

export default ParcelDetailSection
