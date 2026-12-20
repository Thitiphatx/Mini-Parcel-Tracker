import type React from 'react'
import { CheckIcon, CircleIcon } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { ParcelStatus } from '@/types/parcel'
import { formatDateTime, getParcelStatusBadge } from '@/utils/formatter'
import type { ParcelTimeLineSectionProps } from '../interface'

const stages: { status: ParcelStatus, description: string }[] = [
    { status: 'PENDING', description: 'Parcel created and awaiting packing.' },
    { status: 'PACKED', description: 'Parcel prepared for shipment.' },
    { status: 'SHIPPED', description: 'Parcel is on its way to the destination.' },
    { status: 'DELIVERED', description: 'Parcel delivered to the receiver.' },
]

const ParcelTimeLineSection: React.FC<ParcelTimeLineSectionProps> = ({ parcelInfo, isLoading }) => {

    const visibleStages = parcelInfo?.status === 'CANCELLED'
        ? [stages[0], { status: 'CANCELLED' as const, description: 'Shipment was cancelled.' }]
        : stages
    const currentIndex = visibleStages.findIndex((stage) => stage.status === parcelInfo?.status)

    return (isLoading || parcelInfo ?
        <Card>
            <CardHeader>
                <CardTitle>Delivery timeline</CardTitle>
                <CardDescription>Progress based on the current parcel status.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div role="status" aria-label="Loading delivery timeline" className="flex flex-col gap-5">
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-10 w-3/4" />
                        <Skeleton className="h-10 w-3/4" />
                    </div>
                ) : parcelInfo && (
                <ol className="flex flex-col">
                    {visibleStages.map((stage, index) => {
                        const isCurrent = index === currentIndex
                        const isComplete = index < currentIndex
                        return (
                            <li key={stage.status} className="relative flex gap-3 pb-6 last:pb-0" aria-current={isCurrent ? 'step' : undefined}>
                                {index < visibleStages.length - 1 && (
                                    <span aria-hidden="true" className="absolute top-7 bottom-0 left-3 w-px bg-border" />
                                )}
                                <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${isCurrent ? 'border-foreground bg-background text-foreground ring-2 ring-muted' : isComplete ? 'border-border bg-muted text-foreground' : 'border-border bg-background text-muted-foreground'}`} aria-hidden="true">
                                    {isComplete ? <CheckIcon className="size-4" /> : <CircleIcon className="size-3" />}
                                </span>
                                <div className="flex flex-col gap-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {getParcelStatusBadge(stage.status)}
                                        {isCurrent && <span className="text-xs text-muted-foreground">Current</span>}
                                        {isComplete && <span className="text-xs text-muted-foreground">Completed</span>}
                                        {!isCurrent && !isComplete && <span className="text-xs text-muted-foreground">Upcoming</span>}
                                    </div>
                                    <p className="text-sm text-muted-foreground">{stage.description}</p>
                                    {index === 0 && (
                                        <time dateTime={parcelInfo.created_at} className="text-xs text-muted-foreground">
                                            {formatDateTime(new Date(parcelInfo.created_at))}
                                        </time>
                                    )}
                                </div>
                            </li>
                        )
                    })}
                </ol>
                )}
            </CardContent>
        </Card>
        : null
    )
}

export default ParcelTimeLineSection
