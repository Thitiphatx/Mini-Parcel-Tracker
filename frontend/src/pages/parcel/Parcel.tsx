import { ArrowLeftIcon, LoaderCircleIcon, MoreHorizontalIcon } from 'lucide-react'
import type React from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { ButtonGroup } from '@/components/ui/button-group'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { apiClient } from '@/lib/axios'
import type { ParcelDetail, ParcelStatus } from '@/types/parcel'
import type { ApiResponse } from '@/types/response'
import { parcelStatusColors } from '@/utils/formatter'
import ParcelDetailSection from './components/ParcelDetailSection'
import ParcelTimeLineSection from './components/ParcelTimeLineSection'

const ALLOWED_STATUSES: Record<ParcelStatus, ParcelStatus[]> = {
    PENDING: ['PACKED', 'CANCELLED'],
    PACKED: ['SHIPPED', 'CANCELLED'],
    SHIPPED: ['DELIVERED'],
    DELIVERED: [],
    CANCELLED: [],
}

const statusButtonHover: Record<ParcelStatus, string> = {
    PENDING: 'hover:bg-slate-200 dark:hover:bg-slate-700',
    PACKED: 'hover:bg-sky-200 dark:hover:bg-sky-900',
    SHIPPED: 'hover:bg-indigo-200 dark:hover:bg-indigo-900',
    DELIVERED: 'hover:bg-green-200 dark:hover:bg-green-900',
    CANCELLED: 'hover:bg-destructive/20 dark:hover:bg-destructive/30',
}

const Parcel: React.FC = () => {
    const { id } = useParams<{ id: string }>()
    const [parcelInfo, setParcelInfo] = useState<ParcelDetail | undefined>(undefined)
    const [isLoadingUpdateParcel, setIsLoadingUpdateParcel] = useState(false)
    const [isLoadError, setIsLoadError] = useState(false)
    const [isUpdateError, setIsUpdateError] = useState(false)
    const [requestAttempt, setRequestAttempt] = useState(0)
    const updateController = useRef<AbortController | undefined>(undefined)
    const request = useMemo(() => ({ id, attempt: requestAttempt }), [id, requestAttempt])
    const [loadedRequest, setLoadedRequest] = useState<typeof request | undefined>(undefined)

    const isLoadingParcelInfo = Boolean(id && loadedRequest !== request)
    const currentParcel = loadedRequest === request && parcelInfo?.id === Number(id) ? parcelInfo : undefined
    const nextStatuses = currentParcel ? ALLOWED_STATUSES[currentParcel.status] : []
    const nextStatus = nextStatuses.find((status) => status !== 'CANCELLED')
    const canCancel = nextStatuses.includes('CANCELLED')

    const handleRetry = useCallback(() => {
        setRequestAttempt((attempt) => attempt + 1)
    }, [])

    const handleUpdateParcelStatus = useCallback(async (status: ParcelStatus) => {
        if (!currentParcel || !ALLOWED_STATUSES[currentParcel.status].includes(status) || updateController.current) return
        const controller = new AbortController()
        updateController.current = controller
        try {
            setIsLoadingUpdateParcel(true)
            setIsUpdateError(false)
            const { data } = await apiClient.patch<ApiResponse<ParcelDetail>>(`/parcels/${currentParcel.id}/status`, { status }, { signal: controller.signal })
            if (controller.signal.aborted) return
            if (data.success) {
                setParcelInfo(data.data)
                toast.add({ type: 'success', title: 'Status updated', description: `Parcel status is now ${data.data.status}.` })
            }
            else setIsUpdateError(true)
        } catch {
            if (controller.signal.aborted) return
            setIsUpdateError(true)
        } finally {
            updateController.current = undefined
            setIsLoadingUpdateParcel(false)
        }
    }, [currentParcel])

    useEffect(() => {
        if (!request.id) return
        const controller = new AbortController()
        void apiClient.get<ApiResponse<ParcelDetail>>(`/parcels/${request.id}`, { signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return
                if (data.success) {
                    setParcelInfo(data.data)
                    setIsLoadError(false)
                    setIsUpdateError(false)
                } else {
                    setParcelInfo(undefined)
                    setIsLoadError(true)
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setParcelInfo(undefined)
                    setIsLoadError(true)
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoadedRequest(request)
            })
        return () => {
            controller.abort()
            updateController.current?.abort()
        }
    }, [request])

    return (
        <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
            <Link to="/" className={buttonVariants({ variant: 'outline', className: 'self-start' })}>
                <ArrowLeftIcon data-icon="inline-start" /> Back to parcels
            </Link>
            <header>
                <h1 className="text-2xl font-semibold tracking-tight">Parcel details</h1>
                <p className="mt-1 text-sm text-muted-foreground">View parcel information and delivery progress.</p>
            </header>
            {!isLoadingParcelInfo && isLoadError ? (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
                    <p className="text-sm text-destructive">Unable to load parcel.</p>
                    <Button variant="outline" onClick={handleRetry}>Try again</Button>
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    {!isLoadingParcelInfo && isUpdateError && <p role="alert" className="text-sm text-destructive">Unable to update parcel status.</p>}
                    {!isLoadingParcelInfo && (nextStatus || canCancel) && (
                        <div className="flex justify-end">
                            <ButtonGroup>
                                {nextStatus && (
                                    <Button
                                        className={`${parcelStatusColors[nextStatus]} ${statusButtonHover[nextStatus]}`}
                                        disabled={isLoadingUpdateParcel}
                                        onClick={() => void handleUpdateParcelStatus(nextStatus)}
                                    >
                                        {isLoadingUpdateParcel && <LoaderCircleIcon className="animate-spin" aria-hidden="true" />}
                                        {isLoadingUpdateParcel ? 'Updating…' : `Mark as ${nextStatus}`}
                                    </Button>
                                )}
                                {canCancel && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger render={
                                            <Button variant="outline" size="icon" disabled={isLoadingUpdateParcel} aria-label="More options">
                                                <MoreHorizontalIcon />
                                            </Button>
                                        } />
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuGroup>
                                                <DropdownMenuItem variant="destructive" onClick={() => void handleUpdateParcelStatus('CANCELLED')}>
                                                    Cancel shipping
                                                </DropdownMenuItem>
                                            </DropdownMenuGroup>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                            </ButtonGroup>
                        </div>
                    )}
                    <div className="grid items-start gap-6 md:grid-cols-2" aria-busy={isLoadingParcelInfo}>
                        <ParcelDetailSection parcelInfo={currentParcel} isLoading={isLoadingParcelInfo} />
                        <ParcelTimeLineSection parcelInfo={currentParcel} isLoading={isLoadingParcelInfo} />
                    </div>
                </div>
            )}
        </main>
    )
}

export default Parcel
